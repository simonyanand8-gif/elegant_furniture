import express from 'express';
import { getDb } from '../db/database.js';

const router = express.Router();

function formatProduct(row) {
  return {
    id: Number(row.id),
    slug: row.slug,
    category: row.category,
    name: { hy: row.name_hy, en: row.name_en, ru: row.name_ru },
    subtitle: { hy: row.subtitle_hy, en: row.subtitle_en, ru: row.subtitle_ru },
    description: { hy: row.description_hy, en: row.description_en, ru: row.description_ru },
    basePriceAmd: Number(row.base_price_amd),
    leadDays: Number(row.lead_days),
    dimensionsSummary: row.dimensions_summary,
    frame: { hy: row.frame_hy, en: row.frame_en, ru: row.frame_ru },
    certifications: JSON.parse(row.certifications_json),
    options: JSON.parse(row.options_json)
  };
}

router.get('/products', async (req, res, next) => {
  try {
    const db = getDb();
    const category = typeof req.query.category === 'string' ? req.query.category.trim().toLowerCase() : '';

    let rows;
    if (category && category !== 'all') {
      rows = await db.queryAll(
        `SELECT * FROM products
         WHERE active = 1 AND category = ?
         ORDER BY sort_order ASC`,
        [category]
      );
    } else {
      rows = await db.queryAll(
        `SELECT * FROM products
         WHERE active = 1
         ORDER BY sort_order ASC`
      );
    }

    return res.json({
      products: rows.map(formatProduct),
      currency: 'AMD',
      usdRateApprox: 390
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const db = getDb();
    const slug = String(req.params.slug || '').trim().toLowerCase();
    const row = await db.queryOne('SELECT * FROM products WHERE slug = ? AND active = 1', [slug]);
    if (!row) {
      return res.status(404).json({ error: 'Կահույքի մոդելը չի գտնվել / Furniture model not found' });
    }
    return res.json({ product: formatProduct(row) });
  } catch (err) {
    return next(err);
  }
});

export default router;
