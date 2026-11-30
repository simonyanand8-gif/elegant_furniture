import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config/env.js';

let dbInstance = null;

export function initDatabase(customPath = null) {
  const dbFilePath = customPath || config.dbPath;
  if (dbFilePath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbFilePath), { recursive: true });
  }

  const db = new DatabaseSync(dbFilePath);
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
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON security_audit_logs(created_at);
  `);

  dbInstance = db;
  return db;
}

export function getDb() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
