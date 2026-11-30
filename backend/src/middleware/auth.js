import { config } from '../config/env.js';
import { getDb } from '../db/database.js';
import { verifyToken } from '../security/jwt.js';
import { logAuditEvent } from '../security/audit.js';

function resolveUserFromCookie(req) {
  const token = req.cookies?.[config.cookieName];
  if (!token) return null;

  const payload = verifyToken(token);
  if (!payload || !payload.sub || !payload.jti) return null;

  const db = getDb();
  const session = db.prepare(`
    SELECT jti, user_id, expires_at, revoked
    FROM sessions
    WHERE jti = ? AND user_id = ?
  `).get(payload.jti, payload.sub);

  if (!session || session.revoked === 1) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) return null;

  const user = db.prepare(`
    SELECT id, full_name, email, phone, role, created_at
    FROM users
    WHERE id = ?
  `).get(session.user_id);

  if (!user) return null;
  return { ...user, jti: session.jti };
}

export function optionalAuth(req, _res, next) {
  req.user = resolveUserFromCookie(req);
  return next();
}

export function requireAuth(req, res, next) {
  const user = resolveUserFromCookie(req);
  if (!user) {
    return res.status(401).json({
      error: 'Պահանջվում է մուտք գործել համակարգ / Authentication required'
    });
  }
  req.user = user;
  return next();
}

export function requireAdmin(req, res, next) {
  const user = resolveUserFromCookie(req);
  if (!user) {
    return res.status(401).json({
      error: 'Պահանջվում է ադմինիստրատորի մուտք / Admin authentication required'
    });
  }
  if (user.role !== 'admin') {
    logAuditEvent({
      action: 'ADMIN_ACCESS_DENIED',
      severity: 'critical',
      userId: user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { path: req.originalUrl, role: user.role }
    });
    return res.status(403).json({
      error: 'Մուտքը արգելված է / Administrator privileges required'
    });
  }
  req.user = user;
  return next();
}
