import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config, isAllowedOrigin } from './config/env.js';
import { initDatabase } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { csrfProtection } from './security/csrf.js';
import { createRateLimiter } from './security/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import catalogRoutes from './routes/catalog.js';
import authRoutes from './routes/auth.js';
import ordersRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';
import seoRoutes, { buildCatalogJsonLd, buildNoscriptCatalogHtml } from './routes/seo.js';
import { getDb } from './db/database.js';

export async function createApp({ dbPath = null } = {}) {
  await initDatabase(dbPath);
  await seedDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Strict HTTP Security Headers via Helmet
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'", config.frontendOrigin],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"]
        }
      },
      crossOriginEmbedderPolicy: false,
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
    })
  );

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (isAllowedOrigin(origin, req)) {
        return callback(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'X-CSRF-Token']
        });
      }
      return callback(new Error('CORS blocked'));
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '100kb', strict: true }));

  // Global API rate limiter
  const apiRateLimiter = createRateLimiter({
    windowMs: 60 * 1000,
    maxRequests: 150,
    keyPrefix: 'api_global'
  });

  app.use('/api', apiRateLimiter);

  // Health & security metadata endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      brand: 'Elegant Furniture',
      domain: config.siteDomain,
      security: {
        httpOnlyCookies: true,
        csrfDoubleSubmit: true,
        serverSidePricing: true,
        passwordHashing: 'scrypt-n16384',
        auditLogging: true
      }
    });
  });

  // Apply CSRF protection to all state-changing API endpoints
  app.use('/api', csrfProtection);

  // API Routes
  app.use('/api/catalog', catalogRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/orders', ordersRoutes);
  app.use('/api/admin', adminRoutes);

  // Technical SEO endpoints (/robots.txt, /sitemap.xml)
  app.use('/', seoRoutes);

  // Serve /images directly from frontend/public/images first with ETag revalidation (no-cache)
  // so replacing any image in frontend/public/images updates live immediately without rebuilds
  const publicImagesPath = path.resolve(config.frontendDistPath, '..', 'public', 'images');
  if (fs.existsSync(publicImagesPath)) {
    app.use(
      '/images',
      express.static(publicImagesPath, {
        etag: true,
        lastModified: true,
        maxAge: 0,
        setHeaders(res) {
          res.setHeader('Cache-Control', 'no-cache');
        }
      })
    );
  }

  // Serve built frontend in production or single-server mode with server-side SEO injection
  if (fs.existsSync(config.frontendDistPath)) {
    const indexHtmlPath = path.join(config.frontendDistPath, 'index.html');
    app.use(express.static(config.frontendDistPath, { index: false, maxAge: '7d' }));

    app.get('*', async (req, res, next) => {
      if (req.path.startsWith('/api')) return next();

      try {
        let html = fs.readFileSync(indexHtmlPath, 'utf8');
        const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
        const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${config.port}`;
        const baseUrl = config.isProduction ? `https://${config.siteDomain}` : `${proto}://${host}`;

        const { products, jsonLd } = await buildCatalogJsonLd(baseUrl);
        let seoHead = `<script type="application/ld+json">${jsonLd}</script>`;

        // Dynamic per-product SEO title, description, canonical & Open Graph for /furniture/:slug
        const productMatch = req.path.match(/^\/furniture\/([a-z0-9-]+)\/?$/i);
        if (productMatch) {
          const slug = productMatch[1].toLowerCase();
          const db = getDb();
          const product = await db.queryOne('SELECT * FROM products WHERE slug = ? AND active = 1', [slug]);
          if (product) {
            const opts = JSON.parse(product.options_json);
            const firstImg = opts.colors?.[0]?.image || '/images/hero-showroom.jpg';
            const safeTitle = `${product.name_hy} — Կահույք Պատվերով | Elegant Furniture`;
            const safeDesc = `${product.name_hy} (${product.name_en}) սկսած ${product.base_price_amd.toLocaleString('en-US')} ֏-ից։ ${product.subtitle_hy}։ Պատվիրեք օնլայն գույնի և որակի ընտրությամբ՝ elegantfurniture.am։`;
            const productUrl = `${baseUrl}/furniture/${product.slug}`;
            const productImgUrl = `${baseUrl}${firstImg}`;

            html = html
              .replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
              .replace(
                /<meta\s+name="description"[\s\S]*?\/>/,
                `<meta name="description" content="${safeDesc.replace(/"/g, '&quot;')}" />`
              )
              .replace(
                /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
                `<link rel="canonical" href="${productUrl}" />`
              )
              .replace(
                /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:url" content="${productUrl}" />`
              )
              .replace(
                /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:title" content="${safeTitle.replace(/"/g, '&quot;')}" />`
              )
              .replace(
                /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
                `<meta property="og:image" content="${productImgUrl}" />`
              );
          }
        }

        html = html
          .replace('<!--SSR_SEO_HEAD-->', seoHead)
          .replace('<!--SSR_NOSCRIPT_CATALOG-->', buildNoscriptCatalogHtml(products));

        res.type('text/html; charset=utf-8');
        return res.send(html);
      } catch (err) {
        return next(err);
      }
    });
  }

  app.use(errorHandler);
  return app;
}

// Start server when run directly
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]).endsWith('server.js');
if (isDirectRun) {
  createApp()
    .then((app) => {
      app.listen(config.port, () => {
        console.log(`[Elegant Furniture] Secure backend running on http://localhost:${config.port} (${config.siteDomain})`);
      });
    })
    .catch((err) => {
      console.error('[Elegant Furniture] Failed to start server:', err);
      process.exit(1);
    });
}
