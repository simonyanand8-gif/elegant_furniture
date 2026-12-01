import express from 'express';
import { getDb, nowTimestamp } from '../db/database.js';
import { requireAdmin } from '../middleware/auth.js';
import { logAuditEvent } from '../security/audit.js';
import { updateOrderStatusSchema } from '../security/validation.js';

const router = express.Router();

// Every route under /api/admin strictly requires admin role
router.use(requireAdmin);

router.get('/overview', async (_req, res, next) => {
  try {
    const db = getDb();
    const orderStats = await db.queryOne(`
      SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_price_amd ELSE 0 END), 0) AS total_revenue_amd,
        SUM(CASE WHEN status = 'pending_review' THEN 1 ELSE 0 END) AS pending_orders,
        SUM(CASE WHEN status = 'in_production' THEN 1 ELSE 0 END) AS in_production_orders
      FROM orders
    `);

    const swatchRow = await db.queryOne('SELECT COUNT(*) AS count FROM swatch_requests');
    const userRow = await db.queryOne('SELECT COUNT(*) AS count FROM users');
    const alertRow = await db.queryOne(`
      SELECT COUNT(*) AS count FROM security_audit_logs
      WHERE severity IN ('warn', 'critical')
    `);

    return res.json({
      stats: {
        totalOrders: Number(orderStats?.total_orders || 0),
        totalRevenueAmd: Number(orderStats?.total_revenue_amd || 0),
        pendingOrders: Number(orderStats?.pending_orders || 0),
        inProductionOrders: Number(orderStats?.in_production_orders || 0),
        swatchRequests: Number(swatchRow?.count || 0),
        registeredUsers: Number(userRow?.count || 0),
        securityAlerts: Number(alertRow?.count || 0)
      },
      storage: {
        engine: db.engine,
        isPersistentCloud: db.isPersistentCloud
      }
    });
  } catch (err) {
    return next(err);
  }
});

// Chronological list of all orders (newest first by default, or oldest first via ?sort=asc)
router.get('/orders', async (req, res, next) => {
  try {
    const db = getDb();
    const sortDir = String(req.query.sort || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    const orders = await db.queryAll(`
      SELECT * FROM orders
      ORDER BY created_at ${sortDir}, id ${sortDir}
      LIMIT 500
    `);
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

router.patch('/orders/:orderNumber/status', async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const parsed = updateOrderStatusSchema.parse(req.body);
    const db = getDb();

    const existing = await db.queryOne('SELECT id, status FROM orders WHERE order_number = ?', [orderNumber]);
    if (!existing) {
      return res.status(404).json({ error: 'Պատվերը չի գտնվել' });
    }

    await db.execute(
      `UPDATE orders
       SET status = ?, admin_note = ?, updated_at = ?
       WHERE order_number = ?`,
      [parsed.status, parsed.adminNote || '', nowTimestamp(), orderNumber]
    );

    logAuditEvent({
      action: 'ORDER_STATUS_UPDATED',
      severity: 'info',
      userId: req.user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { orderNumber, previousStatus: existing.status, newStatus: parsed.status }
    });

    const updated = await db.queryOne('SELECT * FROM orders WHERE order_number = ?', [orderNumber]);
    return res.json({ order: updated });
  } catch (err) {
    return next(err);
  }
});

// Admin-only explicit permanent deletion of an order (protected by RBAC + CSRF + Audit Log)
router.delete('/orders/:orderNumber', async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber || '').trim().toUpperCase();
    const db = getDb();

    const existing = await db.queryOne(
      'SELECT order_number, customer_name, product_name_hy, total_price_amd FROM orders WHERE order_number = ?',
      [orderNumber]
    );
    if (!existing) {
      return res.status(404).json({ error: 'Պատվերը չի գտնվել / Order not found' });
    }

    await db.execute('DELETE FROM orders WHERE order_number = ?', [orderNumber]);

    logAuditEvent({
      action: 'ORDER_DELETED',
      severity: 'warn',
      userId: req.user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: {
        orderNumber: existing.order_number,
        customerName: existing.customer_name,
        product: existing.product_name_hy,
        totalPriceAmd: Number(existing.total_price_amd)
      }
    });

    return res.json({ deleted: true, orderNumber });
  } catch (err) {
    return next(err);
  }
});

router.get('/swatches', async (_req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.queryAll('SELECT * FROM swatch_requests ORDER BY created_at DESC, id DESC LIMIT 300');
    return res.json({
      swatches: rows.map((r) => ({
        ...r,
        selectedColors: JSON.parse(r.selected_colors_json)
      }))
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/swatches/:requestCode', async (req, res, next) => {
  try {
    const requestCode = String(req.params.requestCode || '').trim().toUpperCase();
    const db = getDb();

    const existing = await db.queryOne(
      'SELECT request_code, customer_name FROM swatch_requests WHERE request_code = ?',
      [requestCode]
    );
    if (!existing) {
      return res.status(404).json({ error: 'Նմուշի հայտը չի գտնվել / Swatch request not found' });
    }

    await db.execute('DELETE FROM swatch_requests WHERE request_code = ?', [requestCode]);

    logAuditEvent({
      action: 'SWATCH_DELETED',
      severity: 'info',
      userId: req.user.id,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { requestCode: existing.request_code, customerName: existing.customer_name }
    });

    return res.json({ deleted: true, requestCode });
  } catch (err) {
    return next(err);
  }
});

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const db = getDb();
    const logs = await db.queryAll(`
      SELECT id, action, severity, user_id, ip_address, user_agent, details_json, created_at
      FROM security_audit_logs
      ORDER BY id DESC
      LIMIT 150
    `);
    return res.json({ logs });
  } catch (err) {
    return next(err);
  }
});

export default router;
