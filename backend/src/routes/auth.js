import express from 'express';
import { config } from '../config/env.js';
import { getDb, nowTimestamp } from '../db/database.js';
import { hashPassword, validatePasswordStrength, verifyPassword } from '../security/password.js';
import { signToken } from '../security/jwt.js';
import { issueCsrfCookie } from '../security/csrf.js';
import { clearFailedLogins, createRateLimiter, isAccountLocked, recordFailedLogin } from '../security/rateLimit.js';
import { logAuditEvent } from '../security/audit.js';
import { loginSchema, registerSchema } from '../security/validation.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';

const router = express.Router();

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  keyPrefix: 'auth',
  message: 'Մուտքի չափից շատ փորձեր։ Խնդրում ենք փորձել 15 րոպե անց։'
});

function setSessionCookie(res, token) {
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.isProduction,
    path: '/',
    maxAge: config.sessionTtlSeconds * 1000
  });
}

router.get('/csrf-token', (_req, res) => {
  const csrfToken = issueCsrfCookie(res);
  return res.json({ csrfToken });
});

router.get('/me', optionalAuth, (req, res) => {
  if (!req.user) {
    return res.json({ authenticated: false, user: null });
  }
  return res.json({
    authenticated: true,
    user: {
      id: req.user.id,
      fullName: req.user.full_name,
      email: req.user.email,
      phone: req.user.phone,
      role: req.user.role
    }
  });
});

router.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = registerSchema.parse(req.body);
    const strength = validatePasswordStrength(parsed.password);
    if (!strength.valid) {
      return res.status(400).json({ error: strength.message });
    }

    const db = getDb();
    const existing = await db.queryOne('SELECT id FROM users WHERE email = ?', [parsed.email]);
    if (existing) {
      return res.status(409).json({
        error: 'Այս էլ. հասցեով հաշիվ արդեն գոյություն ունի / Account already exists'
      });
    }

    const passwordHash = hashPassword(parsed.password);
    const now = nowTimestamp();
    const userId = await db.insertAndGetId(
      `INSERT INTO users (full_name, email, phone, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, 'customer', ?)`,
      [parsed.fullName, parsed.email, parsed.phone, passwordHash, now]
    );

    const { token, jti, expiresAt } = signToken({ sub: userId, role: 'customer' });

    await db.execute(
      `INSERT INTO sessions (jti, user_id, expires_at, ip_address, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [jti, userId, expiresAt, req.ip || 'unknown', now]
    );

    setSessionCookie(res, token);
    const csrfToken = issueCsrfCookie(res);

    logAuditEvent({
      action: 'AUTH_REGISTER',
      severity: 'info',
      userId,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { email: parsed.email }
    });

    return res.status(201).json({
      csrfToken,
      user: {
        id: userId,
        fullName: parsed.fullName,
        email: parsed.email,
        phone: parsed.phone,
        role: 'customer'
      }
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const lockState = isAccountLocked(parsed.email);
    if (lockState.locked) {
      return res.status(423).json({
        error: `Հաշիվը ժամանակավորապես արգելափակվել է անվտանգության նկատառումներով։ Փորձեք ${Math.ceil(lockState.retryAfterSeconds / 60)} րոպեից։`
      });
    }

    const db = getDb();
    const user = await db.queryOne(
      `SELECT id, full_name, email, phone, password_hash, role
       FROM users
       WHERE email = ?`,
      [parsed.email]
    );

    const passwordValid = user ? verifyPassword(parsed.password, user.password_hash) : false;
    if (!user || !passwordValid) {
      recordFailedLogin(parsed.email, req.ip, req.headers['user-agent']);
      logAuditEvent({
        action: 'AUTH_LOGIN_FAILED',
        severity: 'warn',
        userId: user ? user.id : null,
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        details: { email: parsed.email }
      });
      return res.status(401).json({
        error: 'Սխալ էլ. հասցե կամ գաղտնաբառ / Invalid email or password'
      });
    }

    clearFailedLogins(parsed.email);
    const { token, jti, expiresAt } = signToken({ sub: user.id, role: user.role });

    await db.execute(
      `INSERT INTO sessions (jti, user_id, expires_at, ip_address, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [jti, user.id, expiresAt, req.ip || 'unknown', nowTimestamp()]
    );

    setSessionCookie(res, token);
    const csrfToken = issueCsrfCookie(res);

    logAuditEvent({
      action: 'AUTH_LOGIN_SUCCESS',
      severity: 'info',
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { role: user.role }
    });

    return res.json({
      csrfToken,
      user: {
        id: user.id,
        fullName: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    const db = getDb();
    await db.execute('UPDATE sessions SET revoked = 1 WHERE jti = ?', [req.user.jti]);

    res.clearCookie(config.cookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProduction,
      path: '/'
    });
    const csrfToken = issueCsrfCookie(res);

    logAuditEvent({
      action: 'AUTH_LOGOUT',
      severity: 'info',
      userId: req.user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent']
    });

    return res.json({ success: true, csrfToken });
  } catch (err) {
    return next(err);
  }
});

export default router;
