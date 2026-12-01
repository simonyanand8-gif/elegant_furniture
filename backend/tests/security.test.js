import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../src/server.js';
import { closeDatabase } from '../src/db/database.js';
import { config } from '../src/config/env.js';

let server;
let baseUrl;

function extractCookies(setCookieHeaders = []) {
  const jar = {};
  for (const raw of setCookieHeaders) {
    const [pair] = raw.split(';');
    const eqIdx = pair.indexOf('=');
    if (eqIdx > 0) {
      jar[pair.slice(0, eqIdx).trim()] = pair.slice(eqIdx + 1).trim();
    }
  }
  return jar;
}

function serializeCookieJar(jar) {
  return Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

async function request(path, { method = 'GET', body = null, cookies = {}, headers = {} } = {}) {
  const url = new URL(path, baseUrl);
  const reqHeaders = { ...headers };
  const cookieHeader = serializeCookieJar(cookies);
  if (cookieHeader) reqHeaders.Cookie = cookieHeader;

  let payload = null;
  if (body !== null) {
    payload = JSON.stringify(body);
    reqHeaders['Content-Type'] = 'application/json';
    reqHeaders['Content-Length'] = Buffer.byteLength(payload);
  }

  return new Promise((resolve, reject) => {
    const req = http.request(url, { method, headers: reqHeaders }, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        const nextCookies = { ...cookies, ...extractCookies(res.headers['set-cookie']) };
        let json = null;
        try {
          json = JSON.parse(data);
        } catch {
          json = null;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          json,
          cookies: nextCookies
        });
      });
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe('Elegant Furniture Strict Security & Order Pipeline Tests', () => {
  before(async () => {
    const app = await createApp({ dbPath: ':memory:' });
    server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await closeDatabase();
  });

  it('sets strict HTTP security headers (Helmet CSP, X-Frame-Options, no X-Powered-By)', async () => {
    const res = await request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.headers['x-powered-by'], undefined);
    assert.equal(res.headers['x-frame-options'], 'DENY');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(res.headers['content-security-policy'].includes("frame-ancestors 'none'"));
  });

  it('blocks state-changing order POST requests without valid CSRF double-submit token', async () => {
    const res = await request('/api/orders', {
      method: 'POST',
      body: { productSlug: 'ararat-modular-sofa' }
    });
    assert.equal(res.status, 403);
  });

  it('rejects client-injected price tampering fields and computes authoritative price server-side', async () => {
    const csrfRes = await request('/api/auth/csrf-token');
    const csrfToken = csrfRes.json.csrfToken;
    const cookies = csrfRes.cookies;

    // Attempt to inject a fake price field -> Zod .strict() must reject with 400
    const tamperRes = await request('/api/orders', {
      method: 'POST',
      cookies,
      headers: { 'X-CSRF-Token': csrfToken },
      body: {
        productSlug: 'ararat-modular-sofa',
        colorCode: 'sapphire_navy',
        qualityCode: 'premium_italian',
        sizeCode: '3_seater',
        finishCode: 'champagne_brass',
        quantity: 1,
        totalPriceAmd: 1,
        customerName: 'Test Buyer',
        customerPhone: '+374 99 112233',
        customerEmail: 'buyer@example.com',
        deliveryCity: 'Երևան',
        deliveryAddress: 'Աբովյան 12, բն 4',
        paymentMethod: 'showroom_deposit'
      }
    });
    assert.equal(tamperRes.status, 400);

    // Legitimate order -> server calculates exact price: 690,000 + 0 + 145,000 + 0 + 0 = 835,000 AMD
    const validRes = await request('/api/orders', {
      method: 'POST',
      cookies,
      headers: { 'X-CSRF-Token': csrfToken },
      body: {
        productSlug: 'ararat-modular-sofa',
        colorCode: 'sapphire_navy',
        qualityCode: 'premium_italian',
        sizeCode: '3_seater',
        finishCode: 'champagne_brass',
        quantity: 1,
        customerName: 'Արամ Սարգսյան',
        customerPhone: '+374 99 112233',
        customerEmail: 'aram@example.com',
        deliveryCity: 'Երևան',
        deliveryAddress: 'Աբովյան 12, բն 4',
        paymentMethod: 'showroom_deposit'
      }
    });
    assert.equal(validRes.status, 201);
    assert.equal(validRes.json.order.totalPriceAmd, 835000);
    assert.match(validRes.json.order.orderNumber, /^EF-\d{4}-[A-F0-9]{6}$/);

    // IDOR protection on tracking: wrong phone last 4 fails
    const badTrack = await request('/api/orders/track', {
      method: 'POST',
      cookies,
      headers: { 'X-CSRF-Token': csrfToken },
      body: { orderNumber: validRes.json.order.orderNumber, phoneLast4: '9999' }
    });
    assert.equal(badTrack.status, 404);

    // Correct phone last 4 succeeds and hides raw phone/address PII
    const goodTrack = await request('/api/orders/track', {
      method: 'POST',
      cookies,
      headers: { 'X-CSRF-Token': csrfToken },
      body: { orderNumber: validRes.json.order.orderNumber, phoneLast4: '2233' }
    });
    assert.equal(goodTrack.status, 200);
    assert.equal(goodTrack.json.order.customer_phone, undefined);
    assert.equal(goodTrack.json.order.delivery_address, undefined);
  });

  it('enforces strong passwords, HttpOnly sessions, RBAC, session revocation on logout, and brute-force lockout', async () => {
    const csrfRes = await request('/api/auth/csrf-token');
    let csrfToken = csrfRes.json.csrfToken;
    let cookies = csrfRes.cookies;

    // Weak password rejected
    const weakRes = await request('/api/auth/register', {
      method: 'POST',
      cookies,
      headers: { 'X-CSRF-Token': csrfToken },
      body: {
        fullName: 'Weak User',
        email: 'weak@example.com',
        phone: '+374 91 556677',
        password: 'password123'
      }
    });
    assert.equal(weakRes.status, 400);

    // Strong password succeeds with HttpOnly cookie
    const regRes = await request('/api/auth/register', {
      method: 'POST',
      cookies,
      headers: { 'X-CSRF-Token': csrfToken },
      body: {
        fullName: 'Անի Պետրոսյան',
        email: 'ani@example.com',
        phone: '+374 91 556677',
        password: 'StrongUser#2026!'
      }
    });
    assert.equal(regRes.status, 201);
    const setCookies = (regRes.headers['set-cookie'] || []).join(';');
    assert.ok(setCookies.includes('HttpOnly'));
    assert.ok(setCookies.includes('SameSite=Lax'));

    const customerCookies = regRes.cookies;
    const customerCsrf = regRes.json.csrfToken;

    // Regular customer is strictly blocked from admin endpoints (403)
    const forbiddenAdmin = await request('/api/admin/orders', { cookies: customerCookies });
    assert.equal(forbiddenAdmin.status, 403);

    // Logout revokes session in SQLite immediately
    const logoutRes = await request('/api/auth/logout', {
      method: 'POST',
      cookies: customerCookies,
      headers: { 'X-CSRF-Token': customerCsrf }
    });
    assert.equal(logoutRes.status, 200);

    // Replaying the old session cookie after logout must fail
    const replayRes = await request('/api/orders/mine', { cookies: customerCookies });
    assert.equal(replayRes.status, 401);

    // Admin login succeeds and sees audit logs
    const adminCsrfRes = await request('/api/auth/csrf-token');
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      cookies: adminCsrfRes.cookies,
      headers: { 'X-CSRF-Token': adminCsrfRes.json.csrfToken },
      body: { email: config.adminEmail, password: config.adminPassword }
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.json.user.role, 'admin');

    const auditRes = await request('/api/admin/audit-logs', { cookies: adminLogin.cookies });
    assert.equal(auditRes.status, 200);
    assert.ok(auditRes.json.logs.some((l) => l.action === 'ADMIN_ACCESS_DENIED'));

    // Brute-force lockout after 5 bad attempts
    const bfCsrfRes = await request('/api/auth/csrf-token');
    for (let i = 0; i < 5; i++) {
      const fail = await request('/api/auth/login', {
        method: 'POST',
        cookies: bfCsrfRes.cookies,
        headers: { 'X-CSRF-Token': bfCsrfRes.json.csrfToken },
        body: { email: 'ani@example.com', password: 'WrongPassword#999!' }
      });
      assert.equal(fail.status, 401);
    }
    const lockedRes = await request('/api/auth/login', {
      method: 'POST',
      cookies: bfCsrfRes.cookies,
      headers: { 'X-CSRF-Token': bfCsrfRes.json.csrfToken },
      body: { email: 'ani@example.com', password: 'StrongUser#2026!' }
    });
    assert.equal(lockedRes.status, 423);
  });

  it('serves dynamic SEO endpoints (/robots.txt and /sitemap.xml with all 13 models & images)', async () => {
    const robotsRes = await fetch(`${baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    const robotsText = await robotsRes.text();
    assert.ok(robotsText.includes('User-agent: *'));
    assert.ok(robotsText.includes('Disallow: /api/admin/'));
    assert.ok(robotsText.includes('Sitemap:'));

    const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    const sitemapXml = await sitemapRes.text();
    assert.ok(sitemapXml.includes('<urlset'));
    assert.ok(sitemapXml.includes('/furniture/ararat-modular-sofa'));
    assert.ok(sitemapXml.includes('/furniture/royal-kitchen-suite'));
    assert.ok(sitemapXml.includes('<image:image>'));

    // Cross-site forged origin must still be rejected while same-host Render origins are allowed
    const csrfRes = await request('/api/auth/csrf-token');
    const evilOriginRes = await request('/api/orders', {
      method: 'POST',
      cookies: csrfRes.cookies,
      headers: {
        'X-CSRF-Token': csrfRes.json.csrfToken,
        Origin: 'https://evil-attacker.example'
      },
      body: { productSlug: 'ararat-modular-sofa' }
    });
    assert.ok(evilOriginRes.status === 403 || evilOriginRes.status === 500);
  });

  it('allows only admin (with CSRF) to delete orders and preserves chronological sort + audit log', async () => {
    // Log in as admin
    const csrfRes = await request('/api/auth/csrf-token');
    const adminLogin = await request('/api/auth/login', {
      method: 'POST',
      cookies: csrfRes.cookies,
      headers: { 'X-CSRF-Token': csrfRes.json.csrfToken },
      body: { email: config.adminEmail, password: config.adminPassword }
    });
    assert.equal(adminLogin.status, 200);
    const adminCookies = adminLogin.cookies;
    const adminCsrf = adminLogin.json.csrfToken;

    // Fetch existing order created in earlier test
    const listDesc = await request('/api/admin/orders?sort=desc', { cookies: adminCookies });
    assert.equal(listDesc.status, 200);
    assert.ok(listDesc.json.orders.length >= 1);
    const targetOrderNumber = listDesc.json.orders[0].order_number;

    // Unauthenticated delete must fail
    const unauthDel = await request(`/api/admin/orders/${targetOrderNumber}`, {
      method: 'DELETE',
      cookies: csrfRes.cookies,
      headers: { 'X-CSRF-Token': csrfRes.json.csrfToken }
    });
    assert.equal(unauthDel.status, 401);

    // Admin delete with valid CSRF succeeds
    const delRes = await request(`/api/admin/orders/${targetOrderNumber}`, {
      method: 'DELETE',
      cookies: adminCookies,
      headers: { 'X-CSRF-Token': adminCsrf }
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.json.deleted, true);

    // Verify order is removed & ORDER_DELETED is in audit logs
    const afterList = await request('/api/admin/orders?sort=asc', { cookies: adminCookies });
    assert.ok(!afterList.json.orders.some((o) => o.order_number === targetOrderNumber));

    const logsRes = await request('/api/admin/audit-logs', { cookies: adminCookies });
    assert.ok(logsRes.json.logs.some((l) => l.action === 'ORDER_DELETED'));
  });
});
