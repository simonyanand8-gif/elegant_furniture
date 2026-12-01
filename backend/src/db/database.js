import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';
import { config } from '../config/env.js';

const { Pool } = pg;

let adapter = null;

function toPgPlaceholders(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

export function nowTimestamp() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

async function initPostgresSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      jti TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      ip_address TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      name_hy TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ru TEXT NOT NULL,
      subtitle_hy TEXT NOT NULL,
      subtitle_en TEXT NOT NULL,
      subtitle_ru TEXT NOT NULL,
      description_hy TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_ru TEXT NOT NULL,
      base_price_amd INTEGER NOT NULL,
      lead_days INTEGER NOT NULL,
      dimensions_summary TEXT NOT NULL,
      frame_hy TEXT NOT NULL,
      frame_en TEXT NOT NULL,
      frame_ru TEXT NOT NULL,
      certifications_json TEXT NOT NULL,
      options_json TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      product_id INTEGER NOT NULL REFERENCES products(id),
      product_slug TEXT NOT NULL,
      product_name_hy TEXT NOT NULL,
      product_name_en TEXT NOT NULL,
      color_code TEXT NOT NULL,
      color_label_hy TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      quality_code TEXT NOT NULL,
      quality_label_hy TEXT NOT NULL,
      size_code TEXT NOT NULL,
      size_label_hy TEXT NOT NULL,
      finish_code TEXT NOT NULL,
      finish_label_hy TEXT NOT NULL,
      preview_image TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price_amd INTEGER NOT NULL,
      total_price_amd INTEGER NOT NULL,
      estimated_days INTEGER NOT NULL,
      warranty_years INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      delivery_city TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending_review'
        CHECK (status IN ('pending_review', 'confirmed', 'in_production', 'quality_check', 'delivered', 'cancelled')),
      admin_note TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS swatch_requests (
      id SERIAL PRIMARY KEY,
      request_code TEXT NOT NULL UNIQUE,
      user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      product_slug TEXT NOT NULL,
      selected_colors_json TEXT NOT NULL,
      quality_code TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_audit_logs (
      id SERIAL PRIMARY KEY,
      action TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warn', 'critical')),
      user_id INTEGER,
      ip_address TEXT,
      user_agent TEXT,
      details_json TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON security_audit_logs(created_at);
  `);
}

function initSqliteSchema(db) {
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      jti TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      revoked INTEGER NOT NULL DEFAULT 0,
      ip_address TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      name_hy TEXT NOT NULL,
      name_en TEXT NOT NULL,
      name_ru TEXT NOT NULL,
      subtitle_hy TEXT NOT NULL,
      subtitle_en TEXT NOT NULL,
      subtitle_ru TEXT NOT NULL,
      description_hy TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_ru TEXT NOT NULL,
      base_price_amd INTEGER NOT NULL,
      lead_days INTEGER NOT NULL,
      dimensions_summary TEXT NOT NULL,
      frame_hy TEXT NOT NULL,
      frame_en TEXT NOT NULL,
      frame_ru TEXT NOT NULL,
      certifications_json TEXT NOT NULL,
      options_json TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      product_id INTEGER NOT NULL,
      product_slug TEXT NOT NULL,
      product_name_hy TEXT NOT NULL,
      product_name_en TEXT NOT NULL,
      color_code TEXT NOT NULL,
      color_label_hy TEXT NOT NULL,
      color_hex TEXT NOT NULL,
      quality_code TEXT NOT NULL,
      quality_label_hy TEXT NOT NULL,
      size_code TEXT NOT NULL,
      size_label_hy TEXT NOT NULL,
      finish_code TEXT NOT NULL,
      finish_label_hy TEXT NOT NULL,
      preview_image TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price_amd INTEGER NOT NULL,
      total_price_amd INTEGER NOT NULL,
      estimated_days INTEGER NOT NULL,
      warranty_years INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      delivery_city TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending_review'
        CHECK (status IN ('pending_review', 'confirmed', 'in_production', 'quality_check', 'delivered', 'cancelled')),
      admin_note TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS swatch_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_code TEXT NOT NULL UNIQUE,
      user_id INTEGER,
      product_slug TEXT NOT NULL,
      selected_colors_json TEXT NOT NULL,
      quality_code TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'requested',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS security_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warn', 'critical')),
      user_id INTEGER,
      ip_address TEXT,
      user_agent TEXT,
      details_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON security_audit_logs(created_at);
  `);
}

export async function initDatabase(customPath = null) {
  const usePostgres = !customPath && Boolean(config.databaseUrl);

  if (usePostgres) {
    const isLocalPg = /localhost|127\.0\.0\.1/i.test(config.databaseUrl);
    const pool = new Pool({
      connectionString: config.databaseUrl,
      ssl: isLocalPg ? false : { rejectUnauthorized: false },
      max: 10
    });

    await initPostgresSchema(pool);

    adapter = {
      engine: 'postgres',
      isPersistentCloud: true,
      async queryOne(sql, params = []) {
        const res = await pool.query(toPgPlaceholders(sql), params);
        return res.rows[0] || null;
      },
      async queryAll(sql, params = []) {
        const res = await pool.query(toPgPlaceholders(sql), params);
        return res.rows;
      },
      async execute(sql, params = []) {
        const res = await pool.query(toPgPlaceholders(sql), params);
        return { changes: res.rowCount || 0 };
      },
      async insertAndGetId(sql, params = []) {
        const pgSql = `${toPgPlaceholders(sql)} RETURNING id`;
        const res = await pool.query(pgSql, params);
        return Number(res.rows[0]?.id);
      },
      async close() {
        await pool.end();
      }
    };

    console.log('[Elegant Furniture] Connected to permanent PostgreSQL cloud database.');
    return adapter;
  }

  const dbFilePath = customPath || config.dbPath;
  if (dbFilePath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
  }

  const sqlite = new DatabaseSync(dbFilePath);
  initSqliteSchema(sqlite);

  const isEphemeralRender = Boolean(process.env.RENDER) && !dbFilePath.startsWith('/var/data') && !dbFilePath.startsWith('/data');

  adapter = {
    engine: 'sqlite',
    isPersistentCloud: !isEphemeralRender,
    async queryOne(sql, params = []) {
      return sqlite.prepare(sql).get(...params) || null;
    },
    async queryAll(sql, params = []) {
      return sqlite.prepare(sql).all(...params);
    },
    async execute(sql, params = []) {
      const res = sqlite.prepare(sql).run(...params);
      return { changes: Number(res.changes || 0) };
    },
    async insertAndGetId(sql, params = []) {
      const res = sqlite.prepare(sql).run(...params);
      return Number(res.lastInsertRowid);
    },
    async close() {
      sqlite.close();
    }
  };

  if (isEphemeralRender) {
    console.warn(
      '[Elegant Furniture] WARNING: Running SQLite on Render without DATABASE_URL! Orders will reset when Render sleeps. Set DATABASE_URL (free Neon.tech / Supabase PostgreSQL) for permanent order storage.'
    );
  }

  return adapter;
}

export function getDb() {
  if (!adapter) {
    throw new Error('Database not initialized yet. Call await initDatabase() first.');
  }
  return adapter;
}

export async function closeDatabase() {
  if (adapter) {
    await adapter.close();
    adapter = null;
  }
}
