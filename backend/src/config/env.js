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

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  port: Number(process.env.PORT || 4000),
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  siteDomain: process.env.SITE_DOMAIN || 'elegantfurniture.am',
  jwtSecret: getSecret('JWT_SECRET', 'elegant-furniture-dev-jwt'),
  csrfSecret: getSecret('CSRF_SECRET', 'elegant-furniture-dev-csrf'),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@elegantfurniture.am').toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || 'ElegantAdmin#2026!Secure',
  adminName: process.env.ADMIN_NAME || 'Elegant Furniture Admin',
  dbPath: path.resolve(backendRoot, process.env.DB_PATH || './data/elegant_furniture.db'),
  frontendDistPath: path.resolve(backendRoot, '..', 'frontend', 'dist'),
  sessionTtlSeconds: 60 * 60 * 8, // 8 hours
  cookieName: 'ef_session',
  csrfCookieName: 'ef_csrf'
};
