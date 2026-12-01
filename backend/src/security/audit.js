import { getDb, nowTimestamp } from '../db/database.js';

export function logAuditEvent({ action, severity = 'info', userId = null, ip = null, userAgent = null, details = {} }) {
  try {
    const db = getDb();
    const safeUa = userAgent ? String(userAgent).slice(0, 240) : null;
    const safeDetails = JSON.stringify(details || {}).slice(0, 2000);
    Promise.resolve(
      db.execute(
        `INSERT INTO security_audit_logs (action, severity, user_id, ip_address, user_agent, details_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [action, severity, userId, ip || 'unknown', safeUa, safeDetails, nowTimestamp()]
      )
    ).catch((err) => {
      console.error('[AuditLog] Failed to persist security event:', err.message);
    });
  } catch (err) {
    console.error('[AuditLog] Failed to queue security event:', err.message);
  }
}
