import 'dotenv/config';
import express, {type Request} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createApiApp} from './server/apiRouter.js';
import {getEventBySlug, initStore, type RoghaEvent} from './server/roghaStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeJsonLd(obj: unknown): string {
  return JSON.stringify(obj).replaceAll('<', '\\u003c');
}

function getBaseUrl(req: Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//.test(configured) && !configured.includes('MY_APP_URL')) {
    return configured.replace(/\/+$/, '');
  }
  const rawProto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim();
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : req.protocol;
  const rawHost =
    (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim() ||
    req.get('host') ||
    'localhost:3000';
  const host = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : 'localhost:3000';
  return `${proto}://${host}`;
}

function toAbsoluteUrl(urlOrPath: string, baseUrl: string): string {
  if (!urlOrPath) {
    return `${baseUrl}/og-image.jpg`;
  }
  if (/^https?:\/\//.test(urlOrPath)) {
    return urlOrPath;
  }
  return `${baseUrl}${urlOrPath.startsWith('/') ? '' : '/'}${urlOrPath}`;
}

function formatReadableDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return '';
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function injectEventMeta(html: string, event: RoghaEvent, baseUrl: string): string {
  const pageUrl = `${baseUrl}/events/${encodeURIComponent(event.slug)}`;
  const dateLabel = formatReadableDate(event.date);
  const titleText = `${event.title} | Rogha (روغه)`;
  const descRaw = [dateLabel, event.venueName, event.shortDescription].filter(Boolean).join(' · ');
  const descText = (descRaw || 'A Rogha gathering in Peshawar.').slice(0, 180);
  const imageUrl = toAbsoluteUrl(event.coverImageUrl, baseUrl);

  const eventLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.shortDescription || event.description.slice(0, 240),
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    image: [imageUrl],
    organizer: {
      '@type': 'Organization',
      name: 'Rogha (روغه)',
      url: baseUrl,
    },
    offers: {
      '@type': 'Offer',
      price: String(event.feeAmount),
      priceCurrency: event.feeCurrency,
      url: pageUrl,
    },
  };
  if (event.date) eventLd.startDate = event.date;
  if (event.venueName) {
    eventLd.location = {
      '@type': 'Place',
      name: event.venueName,
      address: event.venueAddress || event.venueName,
    };
  }

  const out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(titleText)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="description" content="${escapeHtml(descText)}" />`
    )
    .replace(
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:title" content="${escapeHtml(titleText)}" />`
    )
    .replace(
      /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:description" content="${escapeHtml(descText)}" />`
    )
    .replace(
      /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/,
      `<meta property="og:image" content="${escapeHtml(imageUrl)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:title" content="${escapeHtml(titleText)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:description" content="${escapeHtml(descText)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/,
      `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />`
    );

  const extraTags = [
    `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`,
    `<link rel="canonical" href="${escapeHtml(pageUrl)}" />`,
    `<script type="application/ld+json">${escapeJsonLd(eventLd)}</script>`,
  ].join('\n    ');

  return out.replace('</head>', `    ${extraTags}\n  </head>`);
}

function injectDefaultAbsoluteMeta(html: string, baseUrl: string, reqPath: string): string {
  const imageUrl = `${baseUrl}/og-image.jpg`;
  const logoUrl = `${baseUrl}/images/rogha-logo.jpg`;
  const canonicalUrl = `${baseUrl}${reqPath === '/' ? '' : reqPath}`;
  const isAdminRoute = reqPath === '/admin' || reqPath.startsWith('/admin/');
  let out = html
    .replaceAll(
      'content="/og-image.jpg"',
      `content="${escapeHtml(imageUrl)}"`
    )
    .replaceAll(
      '"logo": "/images/rogha-logo.jpg"',
      `"logo": "${escapeHtml(logoUrl)}"`
    )
    .replaceAll(
      '"image": "/og-image.jpg"',
      `"image": "${escapeHtml(imageUrl)}"`
    );
  if (isAdminRoute) {
    out = out.replace(
      /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/,
      '<meta name="robots" content="noindex, nofollow" />'
    );
  }
  return out.replace(
    '</head>',
    `    <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />\n    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />\n  </head>`
  );
}

async function startServer() {
  await initStore();

  const app = createApiApp();

  let vite: any = null;
  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'custom',
    });
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) return next();
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR disabled in middleware mode */'
        );
        res.status(200).set({'Content-Type': 'application/javascript; charset=utf-8'}).end(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, {index: false}));
  }

  // Dynamic OpenGraph preview injection for shared event links
  app.get('/events/:slug', async (req, res, next) => {
    try {
      const slug = req.params.slug;
      const url = req.originalUrl;
      const baseUrl = getBaseUrl(req);
      let template: string;
      if (!isProduction && vite) {
        template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
        template = await vite.transformIndexHtml(url, template);
      } else {
        template = fs.readFileSync(path.resolve(__dirname, 'dist/index.html'), 'utf8');
      }
      const event = await getEventBySlug(slug);
      const html = event
        ? injectEventMeta(template, event, baseUrl)
        : injectDefaultAbsoluteMeta(template, baseUrl, `/events/${slug}`);
      res.status(200).set({'Content-Type': 'text/html; charset=utf-8'}).end(html);
    } catch (err) {
      next(err);
    }
  });

  // Return 404 for unknown upload paths
  app.use('/uploads', (_req, res) => {
    res.status(404).end();
  });

  // SPA fallback
  app.use(async (req, res, next) => {
    if (req.method !== 'GET') {
      return next();
    }
    try {
      const url = req.originalUrl;
      const baseUrl = getBaseUrl(req);
      let template: string;
      if (!isProduction && vite) {
        template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
        template = await vite.transformIndexHtml(url, template);
      } else {
        template = fs.readFileSync(path.resolve(__dirname, 'dist/index.html'), 'utf8');
      }
      const html = injectDefaultAbsoluteMeta(template, baseUrl, req.path);
      res.status(200).set({'Content-Type': 'text/html; charset=utf-8'}).end(html);
    } catch (err) {
      next(err);
    }
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Rogha server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
