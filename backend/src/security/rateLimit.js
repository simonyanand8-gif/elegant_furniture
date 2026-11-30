import { logAuditEvent } from './audit.js';

export function createRateLimiter({ windowMs, maxRequests, keyPrefix, message }) {
  const hits = new Map();

  // Periodic cleanup to avoid unbounded memory usage
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, timestamps] of hits.entries()) {
      const valid = timestamps.filter((ts) => now - ts < windowMs);
      if (valid.length === 0) hits.delete(key);
      else hits.set(key, valid);
    }
  }, Math.min(windowMs, 60_000));
  timer.unref();

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    const timestamps = (hits.get(key) || []).filter((ts) => now - ts < windowMs);

    if (timestamps.length >= maxRequests) {
      const retryAfterSec = Math.ceil((windowMs - (now - timestamps[0])) / 1000);
      res.setHeader('Retry-After', String(Math.max(1, retryAfterSec)));
      logAuditEvent({
        action: 'RATE_LIMIT_EXCEEDED',
        severity: 'warn',
        ip,
        userAgent: req.headers['user-agent'],
        details: { keyPrefix, path: req.originalUrl, maxRequests }
      });
      return res.status(429).json({
        error: message || 'Չափից շատ հարցումներ։ Խնդրում ենք սպասել մի քանի րոպե։'
      });
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    return next();
  };
}

// Per-email brute force lockout tracker
const failedLoginTracker = new Map();
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

export function isAccountLocked(email) {
  const key = String(email || '').toLowerCase();
  const entry = failedLoginTracker.get(key);
  if (!entry) return { locked: false };

  const now = Date.now();
  if (entry.lockedUntil && entry.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000)
    };
  }

  if (entry.lockedUntil && entry.lockedUntil <= now) {
    failedLoginTracker.delete(key);
  }
  return { locked: false };
}

export function recordFailedLogin(email, ip, userAgent) {
  const key = String(email || '').toLowerCase();
  const now = Date.now();
  const current = failedLoginTracker.get(key) || { count: 0, firstAt: now, lockedUntil: null };

  // Reset window after 15 minutes
  if (now - current.firstAt > LOCKOUT_MS) {
    current.count = 0;
    current.firstAt = now;
  }

  current.count += 1;
  if (current.count >= MAX_FAILED_ATTEMPTS) {
    current.lockedUntil = now + LOCKOUT_MS;
    logAuditEvent({
      action: 'AUTH_ACCOUNT_LOCKED',
      severity: 'critical',
      ip,
      userAgent,
      details: { email: key, attempts: current.count }
    });
  }
  failedLoginTracker.set(key, current);
}

export function clearFailedLogins(email) {
  failedLoginTracker.delete(String(email || '').toLowerCase());
}
