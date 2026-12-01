import express from 'express';
import { config } from '../config/env.js';
import { getDb } from '../db/database.js';

const router = express.Router();

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getBaseUrl(req) {
  if (config.isProduction) {
    return `https://${config.siteDomain}`;
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${config.port}`;
  return `${proto}://${host}`;
}

export async function buildCatalogJsonLd(baseUrl) {
  const db = getDb();
  const products = await db.queryAll('SELECT * FROM products WHERE active = 1 ORDER BY sort_order ASC');

  const itemListElements = products.map((p, index) => {
    const opts = JSON.parse(p.options_json);
    const firstColor = opts.colors?.[0];
    const imageUrl = firstColor ? `${baseUrl}${firstColor.image}` : `${baseUrl}/images/hero-showroom.jpg`;

    return {
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: `${p.name_hy} — ${p.name_en}`,
        alternateName: p.name_ru,
        description: p.description_hy,
        sku: p.slug.toUpperCase(),
        image: opts.colors.map((c) => `${baseUrl}${c.image}`),
        brand: {
          '@type': 'Brand',
          name: 'Elegant Furniture'
        },
        url: `${baseUrl}/furniture/${p.slug}`,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'AMD',
          price: p.base_price_amd,
          availability: 'https://schema.org/InStock',
          itemCondition: 'https://schema.org/NewCondition',
          seller: {
            '@type': 'FurnitureStore',
            name: 'Elegant Furniture'
          },
          shippingDetails: {
            '@type': 'OfferShippingDetails',
            shippingDestination: {
              '@type': 'DefinedRegion',
              addressCountry: 'AM'
            }
          }
        },
        additionalProperty: [
          {
            '@type': 'PropertyValue',
            name: 'Base Image',
            value: imageUrl
          }
        ]
      }
    };
  });

  const storeSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'FurnitureStore',
        '@id': `${baseUrl}/#organization`,
        name: 'Elegant Furniture — Կահույք Պատվերով Երևանում',
        alternateName: ['Elegant Furniture Armenia', 'Էլեգանտ Կահույք', 'Элегант Мебель Ереван'],
        url: baseUrl,
        logo: `${baseUrl}/images/logo.jpg`,
        image: `${baseUrl}/images/hero-showroom.jpg`,
        description:
          'Պրեմիում կահույք պատվերով Հայաստանում և Երևանում․ հյուրասենյակի բազմոցներ, բազկաթոռներ, խոհանոցի կահույք, ճաշասեղաններ, մահճակալներ և կոմոդներ՝ օնլայն գույնի և որակի ընտրությամբ։',
        priceRange: '֏֏֏',
        currenciesAccepted: 'AMD',
        areaServed: {
          '@type': 'Country',
          name: 'Armenia'
        },
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Yerevan',
          addressRegion: 'Yerevan',
          addressCountry: 'AM'
        },
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '10:00',
            closes: '20:00'
          }
        ],
        makesOffer: itemListElements.slice(0, 6).map((el) => el.item.offers)
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: baseUrl,
        name: 'Elegant Furniture — Կահույք Պատվերով',
        inLanguage: ['hy', 'en', 'ru'],
        publisher: { '@id': `${baseUrl}/#organization` }
      },
      {
        '@type': 'ItemList',
        '@id': `${baseUrl}/#catalog`,
        name: 'Կահույքի Տեսականի — Հյուրասենյակ, Խոհանոց, Ննջասենյակ',
        numberOfItems: itemListElements.length,
        itemListElement: itemListElements
      },
      {
        '@type': 'FAQPage',
        '@id': `${baseUrl}/#faq`,
        mainEntity: [
          {
            '@type': 'Question',
            name: 'Որտե՞ղ պատվիրել որակյալ կահույք Երևանում՝ գույնը նախապես տեսնելով։',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Elegant Furniture (elegantfurniture.am) կայքում կարող եք ընտրել հյուրասենյակի, խոհանոցի և ննջասենյակի կահույք, մեկ սեղմումով փոխել գույնն ու նյութի դասը և ձևակերպել պաշտպանված անհատական պատվեր Երևանում և ՀՀ մարզերում առաքմամբ։'
            }
          },
          {
            '@type': 'Question',
            name: 'Ի՞նչ նյութերից է պատրաստվում խոհանոցի և հյուրասենյակի կահույքը։',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Խոհանոցային կահույքի համար կիրառվում են ավստրիական Egger, իտալական Fenix NTM մատ պանելներ, Blum ֆուրնիտուրա, կվարց և Dekton քարե սեղաներեսներ, իսկ փափուկ կահույքի համար՝ չորացված կաղնի/հաճարենի, HR45/HR50 միջուկ և 35,000–100,000+ Martindale EasyClean գործվածքներ ու Full-Grain կաշի։'
            }
          },
          {
            '@type': 'Question',
            name: 'Քանի՞ տարի երաշխիք և ինչպիսի՞ առաքում է գործում Հայաստանում։',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Գործում է 3-ից մինչև 15 տարվա պաշտոնական երաշխիք՝ կախված ընտրված որակի դասից։ Երևանում չափագրումը, առաքումը և տեղադրումը կատարվում են անվճար, առաքում իրականացվում է նաև ՀՀ բոլոր մարզեր։'
            }
          },
          {
            '@type': 'Question',
            name: 'Կարո՞ղ եմ նախապես ստանալ գործվածքի կամ փայտի նմուշներ տանը տեսնելու համար։',
            acceptedAnswer: {
              '@type': 'Answer',
              text: 'Այո՛, կայքի Պատվերների Ստուդիայում սեղմելով «Անվճար Նմուշներ» կոճակը՝ կարող եք ընտրել մինչև 4 երանգ, և մեր մասնագետները կառաքեն իրական նմուշները ձեր հասցեով։'
            }
          }
        ]
      }
    ]
  };

  return {
    products,
    jsonLd: JSON.stringify(storeSchema).replace(/</g, '\\u003c')
  };
}

export function buildNoscriptCatalogHtml(products) {
  const items = products
    .map(
      (p) =>
        `<li><a href="/furniture/${escapeXml(p.slug)}"><strong>${escapeXml(p.name_hy)}</strong> (${escapeXml(p.name_en)} / ${escapeXml(p.name_ru)}) — սկսած ${p.base_price_amd} AMD</a>: ${escapeXml(p.description_hy)}</li>`
    )
    .join('');

  return `<noscript><section style="padding:24px;font-family:sans-serif;background:#0b0b0e;color:#f6f2eb"><h1>Elegant Furniture — Կահույք Պատվերով Երևանում և Հայաստանում (elegantfurniture.am)</h1><p>Հյուրասենյակի կահույք, խոհանոցի կահույք պատվերով, բազմոցներ, բազկաթոռներ, ճաշասեղաններ, մահճակալներ և կոմոդներ։</p><ul>${items}</ul></section></noscript>`;
}

router.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.type('text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/admin/',
      'Disallow: /api/auth/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`
    ].join('\n')
  );
});

router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const baseUrl = getBaseUrl(req);
    const db = getDb();
    const products = await db.queryAll(
      'SELECT slug, name_hy, options_json FROM products WHERE active = 1 ORDER BY sort_order ASC'
    );

  const today = new Date().toISOString().slice(0, 10);

  const productUrls = products
    .map((p) => {
      const opts = JSON.parse(p.options_json);
      const imageTags = (opts.colors || [])
        .map(
          (c) =>
            `    <image:image><image:loc>${escapeXml(`${baseUrl}${c.image}`)}</image:loc><image:title>${escapeXml(`${p.name_hy} — ${c.label_hy}`)}</image:title></image:image>`
        )
        .join('\n');

      return [
        '  <url>',
        `    <loc>${escapeXml(`${baseUrl}/furniture/${p.slug}`)}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>0.9</priority>',
        imageTags,
        '  </url>'
      ].join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${escapeXml(`${baseUrl}/`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <xhtml:link rel="alternate" hreflang="hy" href="${escapeXml(`${baseUrl}/?lang=hy`)}" />
    <xhtml:link rel="alternate" hreflang="en" href="${escapeXml(`${baseUrl}/?lang=en`)}" />
    <xhtml:link rel="alternate" hreflang="ru" href="${escapeXml(`${baseUrl}/?lang=ru`)}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${baseUrl}/`)}" />
    <image:image>
      <image:loc>${escapeXml(`${baseUrl}/images/hero-showroom.jpg`)}</image:loc>
      <image:title>Elegant Furniture — Կահույք Պատվերով Երևանում</image:title>
    </image:image>
  </url>
${productUrls}
</urlset>`;

  res.type('application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(xml);
  } catch (err) {
    return next(err);
  }
});

export default router;
