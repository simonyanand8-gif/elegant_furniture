import crypto from 'node:crypto';
import express from 'express';
import { getDb, nowTimestamp } from '../db/database.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { createRateLimiter } from '../security/rateLimit.js';
import { logAuditEvent } from '../security/audit.js';
import { createOrderSchema, swatchRequestSchema, trackOrderSchema } from '../security/validation.js';

const router = express.Router();

const orderSubmitLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 12,
  keyPrefix: 'order_create',
  message: 'Պատվերների չափից շատ հարցումներ։ Խնդրում ենք սպասել մի քանի րոպե։'
});

const orderTrackLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'order_track',
  message: 'Պատվերի որոնման չափից շատ փորձեր։'
});

function generateSecureCode(prefix) {
  const year = new Date().getFullYear();
  const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${hex}`;
}

function extractLast4Digits(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.slice(-4);
}

// Authoritative server-side order creation (client NEVER dictates price!)
router.post('/', orderSubmitLimiter, optionalAuth, async (req, res, next) => {
  try {
    const parsed = createOrderSchema.parse(req.body);
    const db = getDb();

    const product = await db.queryOne('SELECT * FROM products WHERE slug = ? AND active = 1', [parsed.productSlug]);
    if (!product) {
      return res.status(404).json({ error: 'Ընտրված կահույքը չի գտնվել / Selected furniture not found' });
    }

    const options = JSON.parse(product.options_json);
    const color = options.colors.find((c) => c.code === parsed.colorCode);
    const quality = options.qualities.find((q) => q.code === parsed.qualityCode);
    const size = options.sizes.find((s) => s.code === parsed.sizeCode);
    const finish = options.finishes.find((f) => f.code === parsed.finishCode);

    if (!color || !quality || !size || !finish) {
      return res.status(400).json({
        error: 'Ընտրված կոնֆիգուրացիայի պարամետրերը անվավեր են / Invalid furniture configuration option'
      });
    }

    const unitPriceAmd = Math.max(
      10000,
      Number(product.base_price_amd) + color.priceDelta + quality.priceDelta + size.priceDelta + finish.priceDelta
    );
    const totalPriceAmd = unitPriceAmd * parsed.quantity;
    const estimatedDays = Number(product.lead_days) + (quality.extraDays || 0);
    const warrantyYears = quality.warrantyYears || 3;
    const orderNumber = generateSecureCode('EF');
    const now = nowTimestamp();

    await db.execute(
      `INSERT INTO orders (
        order_number, user_id, product_id, product_slug, product_name_hy, product_name_en,
        color_code, color_label_hy, color_hex,
        quality_code, quality_label_hy,
        size_code, size_label_hy,
        finish_code, finish_label_hy,
        preview_image, quantity, unit_price_amd, total_price_amd,
        estimated_days, warranty_years,
        customer_name, customer_phone, customer_email,
        delivery_city, delivery_address, payment_method, notes, status,
        created_at, updated_at
      ) VALUES (
        ?, ?, ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?,
        ?, ?,
        ?, ?,
        ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, 'pending_review',
        ?, ?
      )`,
      [
        orderNumber,
        req.user ? req.user.id : null,
        product.id,
        product.slug,
        product.name_hy,
        product.name_en,
        color.code,
        color.label_hy,
        color.hex,
        quality.code,
        quality.label_hy,
        size.code,
        size.label_hy,
        finish.code,
        finish.label_hy,
        color.image,
        parsed.quantity,
        unitPriceAmd,
        totalPriceAmd,
        estimatedDays,
        warrantyYears,
        parsed.customerName,
        parsed.customerPhone,
        parsed.customerEmail,
        parsed.deliveryCity,
        parsed.deliveryAddress,
        parsed.paymentMethod,
        parsed.notes || '',
        now,
        now
      ]
    );

    logAuditEvent({
      action: 'ORDER_CREATED',
      severity: 'info',
      userId: req.user ? req.user.id : null,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: {
        orderNumber,
        productSlug: product.slug,
        colorCode: color.code,
        qualityCode: quality.code,
        totalPriceAmd
      }
    });

    return res.status(201).json({
      order: {
        orderNumber,
        status: 'pending_review',
        productNameHy: product.name_hy,
        productNameEn: product.name_en,
        colorLabelHy: color.label_hy,
        colorHex: color.hex,
        qualityLabelHy: quality.label_hy,
        sizeLabelHy: size.label_hy,
        finishLabelHy: finish.label_hy,
        previewImage: color.image,
        quantity: parsed.quantity,
        unitPriceAmd,
        totalPriceAmd,
        estimatedDays,
        warrantyYears,
        phoneLast4: extractLast4Digits(parsed.customerPhone)
      }
    });
  } catch (err) {
    return next(err);
  }
});

// Authenticated user's own orders only (IDOR-safe)
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const db = getDb();
    const rows = await db.queryAll(
      `SELECT
        order_number, product_slug, product_name_hy, product_name_en,
        color_label_hy, color_hex, quality_label_hy, size_label_hy, finish_label_hy,
        preview_image, quantity, unit_price_amd, total_price_amd,
        estimated_days, warranty_years, delivery_city, payment_method,
        status, admin_note, created_at, updated_at
       FROM orders
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 100`,
      [req.user.id]
    );

    return res.json({ orders: rows });
  } catch (err) {
    return next(err);
  }
});

// Public verified order tracking (requires BOTH cryptographic orderNumber AND phone last 4 digits)
router.post('/track', orderTrackLimiter, async (req, res, next) => {
  try {
    const parsed = trackOrderSchema.parse(req.body);
    const db = getDb();
    const order = await db.queryOne(
      `SELECT
        order_number, product_name_hy, product_name_en,
        color_label_hy, color_hex, quality_label_hy, size_label_hy, finish_label_hy,
        preview_image, quantity, total_price_amd, estimated_days, warranty_years,
        delivery_city, status, admin_note, customer_phone, created_at, updated_at
       FROM orders
       WHERE order_number = ?`,
      [parsed.orderNumber]
    );

    const last4 = order ? extractLast4Digits(order.customer_phone) : '';
    const a = Buffer.from(parsed.phoneLast4, 'utf8');
    const b = Buffer.from(last4.padEnd(4, '_'), 'utf8');
    const verified = Boolean(order) && last4.length === 4 && crypto.timingSafeEqual(a, b);

    if (!verified) {
      logAuditEvent({
        action: 'ORDER_TRACK_FAILED',
        severity: 'warn',
        ip: req.ip,
        userAgent: req.headers['user-agent'],
        details: { orderNumber: parsed.orderNumber }
      });
      return res.status(404).json({
        error: 'Պատվերը չի գտնվել կամ հեռախոսահամարի վերջին 4 թվանշանները չեն համընկնում։'
      });
    }

    const { customer_phone: _omit, ...safeOrder } = order;
    return res.json({ order: safeOrder });
  } catch (err) {
    return next(err);
  }
});

// Free fabric / wood swatch kit request
router.post('/swatches', orderSubmitLimiter, optionalAuth, async (req, res, next) => {
  try {
    const parsed = swatchRequestSchema.parse(req.body);
    const db = getDb();

    const product = await db.queryOne('SELECT slug FROM products WHERE slug = ? AND active = 1', [parsed.productSlug]);
    if (!product) {
      return res.status(404).json({ error: 'Կահույքի մոդելը չի գտնվել' });
    }

    const requestCode = generateSecureCode('SW');
    await db.execute(
      `INSERT INTO swatch_requests (
        request_code, user_id, product_slug, selected_colors_json, quality_code,
        customer_name, customer_phone, delivery_address, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        requestCode,
        req.user ? req.user.id : null,
        parsed.productSlug,
        JSON.stringify(parsed.selectedColors),
        parsed.qualityCode,
        parsed.customerName,
        parsed.customerPhone,
        parsed.deliveryAddress,
        nowTimestamp()
      ]
    );

    logAuditEvent({
      action: 'SWATCH_REQUESTED',
      severity: 'info',
      userId: req.user ? req.user.id : null,
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      details: { requestCode, productSlug: parsed.productSlug }
    });

    return res.status(201).json({
      requestCode,
      message: 'Նմուշների անվճար հավաքածուի հայտը գրանցված է։'
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
