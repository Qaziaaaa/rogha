import express, {type NextFunction, type Request, type Response} from 'express';
import {
  createEvent,
  createGalleryPhoto,
  createRegistration,
  deleteEvent,
  deleteGalleryPhoto,
  deleteImageAsset,
  deleteRegistration,
  getAuthStatus,
  getEventBySlug,
  getImageAsset,
  getSiteSettings,
  initStore,
  isDbConnected,
  isValidImageFilename,
  listEvents,
  listGallery,
  listRegistrations,
  loginAdmin,
  lookupRegistrationStatus,
  saveImageAsset,
  saveSiteSettings,
  setupAdminAccount,
  updateEvent,
  updateGalleryPhoto,
  updateRegistrationStatus,
  verifySessionToken,
} from './roghaStore.js';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024; // Keeps JSON payloads safely under Vercel's 4.5 MB limit

function detectImageType(buffer: Buffer): {ext: 'jpg' | 'png' | 'webp'; contentType: string} | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return {ext: 'jpg', contentType: 'image/jpeg'};
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return {ext: 'png', contentType: 'image/png'};
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return {ext: 'webp', contentType: 'image/webp'};
  }
  return null;
}

function parseBase64Image(dataUrl: unknown): {
  buffer: Buffer;
  contentType: string;
  ext: 'jpg' | 'png' | 'webp';
} {
  if (typeof dataUrl !== 'string') {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('Image must be smaller than 3 MB.');
  }
  const detected = detectImageType(buffer);
  if (!detected) {
    throw new Error('Invalid image file format.');
  }
  return {buffer, ...detected};
}

async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  const session = await verifySessionToken(req.headers.authorization);
  if (!session) {
    res.status(401).json({error: 'Please sign in to access the organizer dashboard.'});
    return;
  }
  (req as Request & {adminEmail?: string}).adminEmail = session.email;
  next();
}

export function createApiApp() {
  const app = express();
  app.set('trust proxy', true);
  app.disable('x-powered-by');

  // Security headers for all API responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Simple in-memory per-IP rate limiter for sensitive public endpoints
  const rateBuckets = new Map<string, {count: number; resetAt: number}>();
  function rateLimit(keyPrefix: string, maxRequests: number, windowMs: number) {
    return (req: Request, res: Response, next: NextFunction): void => {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const key = `${keyPrefix}:${ip}`;
      const now = Date.now();
      const bucket = rateBuckets.get(key);
      if (!bucket || now >= bucket.resetAt) {
        if (rateBuckets.size > 5000) {
          for (const [k, v] of rateBuckets) {
            if (now >= v.resetAt) rateBuckets.delete(k);
          }
        }
        rateBuckets.set(key, {count: 1, resetAt: now + windowMs});
        next();
        return;
      }
      if (bucket.count >= maxRequests) {
        res.status(429).json({error: 'Too many requests. Please try again shortly.'});
        return;
      }
      bucket.count += 1;
      next();
    };
  }

  const limitLogin = rateLimit('login', 10, 15 * 60 * 1000);
  const limitSetup = rateLimit('setup', 5, 15 * 60 * 1000);
  const limitUpload = rateLimit('upload', 20, 15 * 60 * 1000);
  const limitRegister = rateLimit('register', 10, 15 * 60 * 1000);
  const limitStatus = rateLimit('status', 20, 5 * 60 * 1000);

  const jsonBody = express.json({limit: '1mb'});
  const uploadJsonBody = express.json({limit: '4.4mb'});

  // --- Health ---
  app.get('/api/health', async (_req, res) => {
    await initStore();
    res.json({status: 'ok', dbConnected: isDbConnected()});
  });

  // Dynamic SEO sitemap & robots.txt (works identically locally and on Vercel)
  const resolvePublicBaseUrl = (req: Request): string => {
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
  };

  const escapeXml = (str: string) =>
    str
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&apos;');

  const serveSitemap = async (req: Request, res: Response) => {
    try {
      await initStore();
      const events = await listEvents();
      const baseUrl = resolvePublicBaseUrl(req);
      const today = new Date().toISOString().slice(0, 10);

      const staticPaths = [
        {path: '/', changefreq: 'weekly', priority: '1.0'},
        {path: '/events', changefreq: 'daily', priority: '0.9'},
        {path: '/register', changefreq: 'daily', priority: '0.9'},
        {path: '/gallery', changefreq: 'weekly', priority: '0.7'},
        {path: '/about', changefreq: 'monthly', priority: '0.7'},
      ];

      const urls = [
        ...staticPaths.map(
          (entry) =>
            `  <url>\n    <loc>${escapeXml(`${baseUrl}${entry.path}`)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
        ),
        ...events.map((ev) => {
          const lastmod = (ev.updatedAt || ev.createdAt || today).slice(0, 10);
          const priority = ev.status === 'upcoming' ? '0.8' : '0.6';
          return `  <url>\n    <loc>${escapeXml(`${baseUrl}/events/${encodeURIComponent(ev.slug)}`)}</loc>\n    <lastmod>${escapeXml(lastmod)}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
        }),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
      res
        .status(200)
        .setHeader('Content-Type', 'application/xml; charset=utf-8')
        .setHeader('Cache-Control', 'public, max-age=300, s-maxage=600')
        .send(xml);
    } catch {
      res.status(500).setHeader('Content-Type', 'text/plain; charset=utf-8').send('Sitemap error');
    }
  };

  const serveRobots = (req: Request, res: Response) => {
    const baseUrl = resolvePublicBaseUrl(req);
    const txt = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /api/admin/',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n');
    res
      .status(200)
      .setHeader('Content-Type', 'text/plain; charset=utf-8')
      .setHeader('Cache-Control', 'public, max-age=3600')
      .send(txt);
  };

  app.get('/api/sitemap.xml', serveSitemap);
  app.get('/sitemap.xml', serveSitemap);
  app.get('/api/robots.txt', serveRobots);
  app.get('/robots.txt', serveRobots);

  // --- Public API ---
  app.get('/api/public/bootstrap', async (_req, res) => {
    try {
      const [events, gallery, settings] = await Promise.all([
        listEvents(),
        listGallery(),
        getSiteSettings(),
      ]);
      res.json({events, gallery, settings});
    } catch {
      res.status(500).json({error: 'Unable to load gatherings right now.'});
    }
  });

  app.get('/api/public/events/:slug', async (req, res) => {
    try {
      const event = await getEventBySlug(String(req.params.slug || ''));
      if (!event) {
        res.status(404).json({error: 'Gathering not found.'});
        return;
      }
      res.json({event});
    } catch {
      res.status(500).json({error: 'Unable to load this gathering.'});
    }
  });

  // Public gallery / cover image served from MongoDB
  app.get('/api/images/:filename', async (req, res) => {
    const filename = String(req.params.filename || '');
    if (!isValidImageFilename(filename)) {
      res.status(404).end();
      return;
    }
    try {
      const asset = await getImageAsset(filename, 'public');
      if (!asset) {
        res.status(404).end();
        return;
      }
      if (asset.redirectUrl) {
        res.redirect(302, asset.redirectUrl);
        return;
      }
      res.setHeader('Content-Type', asset.contentType);
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
      res.end(asset.buffer);
    } catch {
      res.status(500).end();
    }
  });

  // Guest payment screenshot upload (stored privately in MongoDB)
  app.post('/api/uploads/screenshot', limitUpload, uploadJsonBody, async (req, res) => {
    try {
      const parsed = parseBase64Image(req.body?.dataUrl);
      const filename = await saveImageAsset({...parsed, visibility: 'private'});
      res.status(201).json({file: filename});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not upload screenshot.',
      });
    }
  });

  // Guest event registration submission (supports dynamic custom fields)
  app.post('/api/registrations', limitRegister, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const registration = await createRegistration({
        eventSlug: typeof body.eventSlug === 'string' ? body.eventSlug : '',
        fullName: body.fullName,
        email: body.email,
        phone: body.phone,
        note: body.note,
        answers: body.answers,
        paymentCategory: body.paymentCategory,
        screenshotFile: body.screenshotFile,
        studentIdFile: body.studentIdFile,
      });
      res.status(201).json({
        id: registration.id,
        referenceCode: registration.referenceCode,
        eventTitle: registration.eventTitle,
        fullName: registration.fullName,
        status: registration.status,
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not save your registration.',
      });
    }
  });

  // Public self-serve registration status check (by email or pass code)
  app.post('/api/registrations/status', limitStatus, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const results = await lookupRegistrationStatus(body.query);
      res.json({results});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not check status right now.',
      });
    }
  });

  // --- Admin Auth ---
  app.get('/api/auth/status', async (_req, res) => {
    try {
      res.json(await getAuthStatus());
    } catch {
      res.status(500).json({error: 'Could not check account status.'});
    }
  });

  app.post('/api/auth/setup', limitSetup, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      res.status(201).json(await setupAdminAccount(body.email, body.password));
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not complete setup.',
      });
    }
  });

  app.post('/api/auth/login', limitLogin, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const result = await loginAdmin(body.email, body.password);
      if (!result) {
        res.status(401).json({error: 'Incorrect email or password.'});
        return;
      }
      res.json(result);
    } catch {
      res.status(500).json({error: 'Sign in failed. Please try again.'});
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/auth/me', requireAdmin, (req, res) => {
    res.json({email: (req as Request & {adminEmail?: string}).adminEmail});
  });

  // --- Protected Admin API ---
  app.get('/api/admin/bootstrap', requireAdmin, async (_req, res) => {
    try {
      const [events, registrations, gallery, settings] = await Promise.all([
        listEvents(),
        listRegistrations(),
        listGallery(),
        getSiteSettings(),
      ]);
      res.json({events, registrations, gallery, settings, dbConnected: isDbConnected()});
    } catch {
      res.status(500).json({error: 'Unable to load organizer data.'});
    }
  });

  app.post('/api/admin/uploads', requireAdmin, uploadJsonBody, async (req, res) => {
    try {
      const parsed = parseBase64Image(req.body?.dataUrl);
      const stored = await saveImageAsset({...parsed, visibility: 'public'});
      const url = /^https?:\/\//i.test(stored) ? stored : `/api/images/${stored}`;
      res.status(201).json({url});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Upload failed.',
      });
    }
  });

  app.get('/api/admin/screenshots/:filename', requireAdmin, async (req, res) => {
    const filename = String(req.params.filename || '');
    if (!isValidImageFilename(filename)) {
      res.status(400).json({error: 'Invalid screenshot name.'});
      return;
    }
    try {
      const asset = await getImageAsset(filename, 'private');
      if (!asset) {
        res.status(404).json({error: 'Screenshot not found.'});
        return;
      }
      res.setHeader('Content-Type', asset.contentType);
      res.setHeader('Cache-Control', 'private, max-age=300');
      res.end(asset.buffer);
    } catch {
      res.status(500).json({error: 'Could not load screenshot.'});
    }
  });

  app.post('/api/admin/events', requireAdmin, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      res.status(201).json({event: await createEvent(body)});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not create gathering.',
      });
    }
  });

  app.put('/api/admin/events/:slug', requireAdmin, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const event = await updateEvent(String(req.params.slug || ''), body);
      if (!event) {
        res.status(404).json({error: 'Gathering not found.'});
        return;
      }
      res.json({event});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not update gathering.',
      });
    }
  });

  app.delete('/api/admin/events/:slug', requireAdmin, async (req, res) => {
    try {
      const deleted = await deleteEvent(String(req.params.slug || ''));
      if (!deleted) {
        res.status(404).json({error: 'Gathering not found.'});
        return;
      }
      res.json({ok: true});
    } catch {
      res.status(500).json({error: 'Could not delete gathering.'});
    }
  });

  app.patch('/api/admin/registrations/:id', requireAdmin, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const updated = await updateRegistrationStatus(String(req.params.id || ''), body.status);
      if (!updated) {
        res.status(404).json({error: 'Registration not found.'});
        return;
      }
      res.json({registration: updated});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not update status.',
      });
    }
  });

  app.delete('/api/admin/registrations/:id', requireAdmin, async (req, res) => {
    try {
      const deleted = await deleteRegistration(String(req.params.id || ''));
      if (!deleted) {
        res.status(404).json({error: 'Registration not found.'});
        return;
      }
      if (deleted.screenshotFile) {
        await deleteImageAsset(deleted.screenshotFile);
      }
      if (deleted.studentIdFile) {
        await deleteImageAsset(deleted.studentIdFile);
      }
      res.json({ok: true});
    } catch {
      res.status(500).json({error: 'Could not delete registration.'});
    }
  });

  app.post('/api/admin/gallery', requireAdmin, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      res.status(201).json({photo: await createGalleryPhoto(body)});
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Could not add photo.',
      });
    }
  });

  app.patch('/api/admin/gallery/:id', requireAdmin, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      const photo = await updateGalleryPhoto(String(req.params.id || ''), body);
      if (!photo) {
        res.status(404).json({error: 'Photo not found.'});
        return;
      }
      res.json({photo});
    } catch {
      res.status(500).json({error: 'Could not update photo.'});
    }
  });

  app.delete('/api/admin/gallery/:id', requireAdmin, async (req, res) => {
    try {
      const deleted = await deleteGalleryPhoto(String(req.params.id || ''));
      if (!deleted) {
        res.status(404).json({error: 'Photo not found.'});
        return;
      }
      res.json({ok: true});
    } catch {
      res.status(500).json({error: 'Could not delete photo.'});
    }
  });

  app.put('/api/admin/settings', requireAdmin, jsonBody, async (req, res) => {
    try {
      const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<
        string,
        unknown
      >;
      res.json({settings: await saveSiteSettings(body)});
    } catch {
      res.status(500).json({error: 'Could not save settings.'});
    }
  });

  // Clean JSON 404 for unknown API paths
  app.use('/api', (_req, res) => {
    res.status(404).json({error: 'Not found.'});
  });

  return app;
}
