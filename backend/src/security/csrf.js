import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { logAuditEvent } from './audit.js';

export function generateCsrfToken() {
  const nonce = crypto.randomBytes(24).toString('hex');
  const sig = crypto.createHmac('sha256', config.csrfSecret).update(nonce).digest('hex');
  return `${nonce}.${sig}`;
}

export function verifyCsrfSignature(token) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [nonce, sig] = parts;
  if (!nonce || !sig || nonce.length !== 48 || sig.length !== 64) return false;

  const expectedSig = crypto.createHmac('sha256', config.csrfSecret).update(nonce).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function issueCsrfCookie(res) {
  const token = generateCsrfToken();
  res.cookie(config.csrfCookieName, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProduction,
    path: '/',
    maxAge: 1000 * 60 * 60 * 8
  });
  return token;
}

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // 1. Validate Origin / Referer if present (defense against cross-site form posts)
  const origin = req.headers.origin;
  const allowedOrigins = new Set([
    config.frontendOrigin,
    `http://localhost:${config.port}`,
    `http://127.0.0.1:${config.port}`,
    `https://${config.siteDomain}`,
    `https://www.${config.siteDomain}`
  ]);

  if (origin && !allowedOrigins.has(origin)) {
    logAuditEvent({
      action: 'CSRF_ORIGIN_BLOCKED',
      severity: 'critical',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { origin, path: req.originalUrl }
    });
    return res.status(403).json({ error: 'Forbidden origin' });
  }

  // 2. Validate double-submit HMAC-signed CSRF token
  const cookieToken = req.cookies?.[config.csrfCookieName];
  const headerToken = req.headers['x-csrf-token'];

  if (
    typeof cookieToken !== 'string' ||
    typeof headerToken !== 'string' ||
    !verifyCsrfSignature(cookieToken) ||
    !verifyCsrfSignature(headerToken)
  ) {
    logAuditEvent({
      action: 'CSRF_TOKEN_INVALID',
      severity: 'warn',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { path: req.originalUrl, hasCookie: Boolean(cookieToken), hasHeader: Boolean(headerToken) }
    });
    return res.status(403).json({
      error: 'Անվտանգության CSRF թոքենը անվավեր է կամ ժամկետանց։ Խնդրում ենք թարմացնել էջը։'
    });
  }

  const cookieBuf = Buffer.from(cookieToken, 'utf8');
  const headerBuf = Buffer.from(headerToken, 'utf8');
  if (cookieBuf.length !== headerBuf.length || !crypto.timingSafeEqual(cookieBuf, headerBuf)) {
    logAuditEvent({
      action: 'CSRF_TOKEN_MISMATCH',
      severity: 'critical',
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { path: req.originalUrl }
    });
    return res.status(403).json({
      error: 'Անվտանգության CSRF ստուգումը ձախողվեց։'
    });
  }

  return next();
}
