import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const isProduction = process.env.NODE_ENV === 'production';

function getSecret(name, fallbackSeed) {
  const value = process.env[name];
  if (value && value.length >= 32 && !value.startsWith('change-this')) {
    return value;
  }
  if (isProduction) {
    throw new Error(`FATAL SECURITY ERROR: ${name} must be set to a strong secret (>=32 chars) in production.`);
  }
  // Deterministic per-dev-machine ephemeral secret if not configured in .env
  return crypto.createHash('sha256').update(`${fallbackSeed}:${backendRoot}`).digest('hex');
}

function normalizeOrigin(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

const extraOrigins = String(process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 4000),
  frontendOrigin: normalizeOrigin(process.env.FRONTEND_ORIGIN || 'http://localhost:5173'),
  renderExternalUrl: normalizeOrigin(process.env.RENDER_EXTERNAL_URL || ''),
  extraOrigins,
  siteDomain: process.env.SITE_DOMAIN || 'elegantfurniture.am',
  jwtSecret: getSecret('JWT_SECRET', 'elegant-furniture-dev-jwt'),
  csrfSecret: getSecret('CSRF_SECRET', 'elegant-furniture-dev-csrf'),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@elegantfurniture.am').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'ElegantAdmin#2026!Secure',
  adminName: process.env.ADMIN_NAME || 'Elegant Furniture Admin',
  databaseUrl: String(process.env.DATABASE_URL || '').trim(),
  dbPath: path.resolve(backendRoot, process.env.DB_PATH || './data/elegant_furniture.db'),
  frontendDistPath: path.resolve(backendRoot, '..', 'frontend', 'dist'),
  sessionTtlSeconds: 60 * 60 * 8, // 8 hours
  cookieName: 'ef_session',
  csrfCookieName: 'ef_csrf'
};

export function isAllowedOrigin(origin, req = null) {
  if (!origin) return true;
  const clean = normalizeOrigin(origin);

  const staticAllowed = new Set([
    config.frontendOrigin,
    config.renderExternalUrl,
    `http://localhost:${config.port}`,
    `http://127.0.0.1:${config.port}`,
    `https://${config.siteDomain}`,
    `https://www.${config.siteDomain}`,
    ...config.extraOrigins
  ]);

  if (staticAllowed.has(clean)) return true;

  // Always trust exact same-origin requests to this server's own host (e.g. Render *.onrender.com, custom domain, LAN)
  if (req) {
    const host = req.headers['x-forwarded-host'] || req.get('host');
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
      .split(',')[0]
      .trim();
    if (host && (clean === `${proto}://${host}` || clean === `https://${host}` || clean === `http://${host}`)) {
      return true;
    }
  }

  return false;
}
