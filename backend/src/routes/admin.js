import express from 'express';
import { getDb } from '../db/database.js';
import { requireAdmin } from '../middleware/auth.js';
import { logAuditEvent } from '../security/audit.js';
import { updateOrderStatusSchema } from '../security/validation.js';

const router = express.Router();

// Every route under /api/admin strictly requires admin role
router.use(requireAdmin);

router.get('/overview', (_req, res) => {
  const db = getDb();
  const orderStats = db.prepare(`
    SELECT
      COUNT(*) AS total_orders,
      COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_price_amd ELSE 0 END), 0) AS total_revenue_amd,
      SUM(CASE WHEN status = 'pending_review' THEN 1 ELSE 0 END) AS pending_orders,
      SUM(CASE WHEN status = 'in_production' THEN 1 ELSE 0 END) AS in_production_orders
    FROM orders
  `).get();

  const swatchCount = db.prepare('SELECT COUNT(*) AS count FROM swatch_requests').get().count;
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const securityAlerts = db.prepare(`
    SELECT COUNT(*) AS count FROM security_audit_logs
    WHERE severity IN ('warn', 'critical')
  `).get().count;

  return res.json({
    stats: {
      totalOrders: orderStats.total_orders || 0,
      totalRevenueAmd: orderStats.total_revenue_amd || 0,
      pendingOrders: orderStats.pending_orders || 0,
      inProductionOrders: orderStats.in_production_orders || 0,
      swatchRequests: swatchCount || 0,
      registeredUsers: userCount || 0,
      securityAlerts: securityAlerts || 0
    }
  });
});

router.get('/orders', (_req, res) => {
  const db = getDb();
  const orders = db.prepare(`
    SELECT * FROM orders
    ORDER BY id DESC
    LIMIT 100
  `).all();
  return res.json({ orders });
});

router.patch('/orders/:orderNumber/status', (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const parsed = updateOrderStatusSchema.parse(req.body);
    const db = getDb();

    const existing = db.prepare('SELECT id, status FROM orders WHERE order_number = ?').get(orderNumber);
    if (!existing) {
      return res.status(404).json({ error: 'Պատվերը չի գտնվել' });
    }

    db.prepare(`
      UPDATE orders
      SET status = ?, admin_note = ?, updated_at = datetime('now')
      WHERE order_number = ?
    `).run(parsed.status, parsed.adminNote || '', orderNumber);

    logAuditEvent({
      action: 'ORDER_STATUS_UPDATED',
      severity: 'info',
      userId: req.user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { orderNumber, previousStatus: existing.status, newStatus: parsed.status }
    });

    const updated = db.prepare('SELECT * FROM orders WHERE order_number = ?').get(orderNumber);
    return res.json({ order: updated });
  } catch (err) {
    return next(err);
  }
});

router.get('/swatches', (_req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM swatch_requests ORDER BY id DESC LIMIT 100').all();
  return res.json({
    swatches: rows.map((r) => ({
      ...r,
      selectedColors: JSON.parse(r.selected_colors_json)
    }))
  });
});

router.get('/audit-logs', (_req, res) => {
  const db = getDb();
  const logs = db.prepare(`
    SELECT id, action, severity, user_id, ip_address, user_agent, details_json, created_at
    FROM security_audit_logs
    ORDER BY id DESC
    LIMIT 120
  `).all();
  return res.json({ logs });
});

export default router;
