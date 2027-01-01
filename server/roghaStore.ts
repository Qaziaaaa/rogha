import crypto from 'node:crypto';
import https from 'node:https';
import {Binary, MongoClient, type Db} from 'mongodb';

export type EventStatus = 'upcoming' | 'done';
export type RegistrationStatus = 'pending' | 'approved' | 'declined';
export type FormFieldType = 'text' | 'email' | 'phone' | 'textarea' | 'select';
export type PaymentCategory = '' | 'regular' | 'student';

export interface EventFormField {
  id: string;
  label: string;
  type: FormFieldType;
  required: boolean;
  placeholder: string;
  options: string[];
}

export interface RegistrationAnswer {
  id: string;
  label: string;
  value: string;
}

export interface RoghaEvent {
  slug: string;
  title: string;
  subtitle: string;
  speaker: string;
  shortDescription: string;
  description: string;
  date: string;
  time: string;
  venueName: string;
  venueAddress: string;
  coverImageUrl: string;
  feeAmount: number;
  feeCurrency: string;
  paymentInstructions: string;
  status: EventStatus;
  registrationOpen: boolean;
  featured: boolean;
  formFields: EventFormField[];
  createdAt: string;
  updatedAt: string;
}

export interface EventRegistration {
  id: string;
  referenceCode: string;
  eventSlug: string;
  eventTitle: string;
  fullName: string;
  email: string;
  phone: string;
  note: string;
  answers: RegistrationAnswer[];
  paymentCategory: PaymentCategory;
  screenshotFile: string;
  studentIdFile: string;
  status: RegistrationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface RegistrationStatusLookupItem {
  referenceCode: string;
  eventSlug: string;
  eventTitle: string;
  fullName: string;
  status: RegistrationStatus;
  date: string;
  time: string;
  venueName: string;
  createdAt: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string;
  imageUrl: string;
  eventSlug: string;
  eventTitle: string;
  takenDate: string;
  featured: boolean;
  createdAt: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
}

export interface Collaborator {
  name: string;
  logoUrl: string;
  note: string;
  url: string;
}

export interface SiteSettings {
  instagramUrl: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  communityStatement: string;
  aboutParagraphs: string;
  defaultPaymentNote: string;
  teamMembers: TeamMember[];
  collaborators: Collaborator[];
}

interface StoredImageRecord {
  filename: string;
  contentType: string;
  visibility: 'public' | 'private';
  data: Binary | Buffer;
  createdAt: string;
}

interface AdminAuthRecord {
  key: 'primary';
  email: string;
  salt: string;
  hash: string;
  createdAt: string;
}

interface SessionSecretRecord {
  key: 'session_secret';
  secret: string;
  createdAt: string;
}

export const DEFAULT_FORM_FIELDS: EventFormField[] = [
  {
    id: 'full_name',
    label: 'Full name',
    type: 'text',
    required: true,
    placeholder: 'Your full name',
    options: [],
  },
  {
    id: 'email',
    label: 'Email',
    type: 'email',
    required: true,
    placeholder: 'you@example.com',
    options: [],
  },
  {
    id: 'phone',
    label: 'Phone / WhatsApp',
    type: 'phone',
    required: true,
    placeholder: '03XX XXXXXXX',
    options: [],
  },
  {
    id: 'affiliation',
    label: 'Profession',
    type: 'text',
    required: false,
    placeholder: 'Student, researcher, engineer, reader...',
    options: [],
  },
  {
    id: 'note',
    label: 'Question or note',
    type: 'textarea',
    required: false,
    placeholder: 'Any thought or question you want to bring',
    options: [],
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  instagramUrl: 'https://instagram.com/rogha_pk',
  contactEmail: '',
  contactPhone: '',
  city: 'Peshawar, Pakistan',
  communityStatement:
    'A community club of intellectuals gathering across Peshawar for sharp debate, heritage walks, and unhurried conversation over chai.',
  aboutParagraphs:
    'Rogha (روغه) is an intellectual community club rooted in Peshawar. Instead of formal lecture halls or rehearsed panels, we meet in cafes, courtyards, and historic quarters where ideas can be tested openly and strangers leave as peers.\n\nWhether around a table for Social Gossip aur Ek Cup Chai or walking the lanes of Androon-e-Shehar with historians and archaeologists, each gathering stays small, curious, and honest.',
  defaultPaymentNote:
    'Transfer the fee, choose your payment category, and attach the required screenshots. Student applications need both a student ID and payment screenshot.',
  teamMembers: [
    {
      name: 'Rogha Team',
      role: 'Organizer',
      bio: 'Building spaces for honest conversation, curiosity, and community in Peshawar.',
      imageUrl: '',
    },
    {
      name: 'Rogha Team',
      role: 'Co-organizer',
      bio: 'Helping bring thoughtful people together over chai, ideas, and shared learning.',
      imageUrl: '',
    },
  ],
  collaborators: [],
};

const SEED_NOW = '2026-12-01T10:00:00.000Z';

const LEGACY_EVENT_SPEAKERS: Record<string, string> = {
  'strong-institutions-or-strong-leader': 'Prof. Dr. Aamer Taj',
  'individual-autonomy-vs-social-obligation': 'Dr. Imran Ahmad Sajid',
  'peshawar-the-lost-legacy': 'Dr. Abdul Samad',
};

const INITIAL_EVENTS: RoghaEvent[] = [
  {
    slug: 'strong-institutions-or-strong-leader',
    title: 'Does Pakistan Need Strong Institutions or a Strong Leader?',
    subtitle: 'Social Gossip aur Ek Cup Chai',
    speaker: 'Prof. Dr. Aamer Taj',
    shortDescription:
      'An afternoon debate with Prof. Dr. Aamer Taj examining institutional resilience, civic trust, and leadership in Peshawar.',
    description:
      'Join Rogha for our Social Gossip aur Ek Cup Chai conversation with Prof. Dr. Aamer Taj, Head of the School of Social Sciences at IMSciences Peshawar.\n\nRather than a formal lecture, the afternoon opens into a candid table discussion where every guest can challenge assumptions, share perspectives, and reflect on how lasting governance is actually built. Refreshments and chai are included.',
    date: '2026-12-19',
    time: '2:00 PM - 5:00 PM',
    venueName: 'Golf Club, Peshawar',
    venueAddress: 'PAF Golf Club, Peshawar Cantt',
    coverImageUrl: '/images/event-poster.png',
    feeAmount: 1999,
    feeCurrency: 'PKR',
    paymentInstructions:
      'Regular: PKR 1,999 per person. Students: PKR 1,499 per person (refreshments included). Send via EasyPaisa, JazzCash, or bank transfer. Choose Regular or Student and attach the required screenshots (students: student ID + payment).',
    status: 'upcoming',
    registrationOpen: true,
    featured: true,
    formFields: DEFAULT_FORM_FIELDS.map((f) => ({...f, options: [...f.options]})),
    createdAt: SEED_NOW,
    updatedAt: SEED_NOW,
  },
  {
    slug: 'individual-autonomy-vs-social-obligation',
    title: 'Individual Autonomy vs. Social Obligation',
    subtitle: 'A Debate on Social Contract Theory',
    speaker: 'Dr. Imran Ahmad Sajid',
    shortDescription:
      'Hosted with Fairway Cafe and Dr. Imran Ahmad Sajid, exploring where personal freedom meets shared responsibility.',
    description:
      'In collaboration with Fairway Cafe, this edition of Social Gossip aur Ek Cup Chai examined the tension between individual liberty and collective duty through the lens of social contract theory.\n\nDr. Imran Ahmad Sajid (University of Peshawar) framed the debate before opening the floor to readers, students, and researchers from across the city.',
    date: '2026-12-05',
    time: '2:00 PM - 5:00 PM',
    venueName: 'Fairway Cafe, Golf Club, Peshawar',
    venueAddress: 'Golf Club Road, Peshawar',
    coverImageUrl: '',
    feeAmount: 1799,
    feeCurrency: 'PKR',
    paymentInstructions: '',
    status: 'done',
    registrationOpen: false,
    featured: false,
    formFields: DEFAULT_FORM_FIELDS.map((f) => ({...f, options: [...f.options]})),
    createdAt: SEED_NOW,
    updatedAt: SEED_NOW,
  },
  {
    slug: 'peshawar-the-lost-legacy',
    title: 'Peshawar: The Lost Legacy',
    subtitle: 'Morning Walk through Androon-e-Shehar',
    speaker: 'Dr. Abdul Samad',
    shortDescription:
      'A guided heritage morning exploring the archaeology and forgotten stories of old Peshawar with Dr. Abdul Samad.',
    description:
      'Rogha gathered early for breakfast and a morning session with Dr. Abdul Samad, Director General of Archaeology and Museums KP, followed by a guided walk through historic Androon-e-Shehar.\n\nParticipants traced courtyard architecture, trade routes, and stories of the old city often missed in everyday commutes.',
    date: '2026-11-21',
    time: '9:30 AM - 1:00 PM',
    venueName: 'Androon-e-Shehar, Peshawar',
    venueAddress: 'Old City Quarter',
    coverImageUrl: '',
    feeAmount: 2999,
    feeCurrency: 'PKR',
    paymentInstructions: '',
    status: 'done',
    registrationOpen: false,
    featured: false,
    formFields: DEFAULT_FORM_FIELDS.map((f) => ({...f, options: [...f.options]})),
    createdAt: SEED_NOW,
    updatedAt: SEED_NOW,
  },
];

const INITIAL_GALLERY: GalleryPhoto[] = [
  {
    id: 'gallery-institutions-poster',
    title: 'Strong Institutions or Strong Leader',
    caption:
      'Announcement plate for our December Social Gossip aur Ek Cup Chai gathering with Prof. Dr. Aamer Taj.',
    imageUrl: '/images/event-poster.png',
    eventSlug: 'strong-institutions-or-strong-leader',
    eventTitle: 'Does Pakistan Need Strong Institutions or a Strong Leader?',
    takenDate: '2026-12-19',
    featured: true,
    createdAt: SEED_NOW,
  },
  {
    id: 'gallery-rogha-emblem',
    title: 'Rogha Emblem & Damask Identity',
    caption:
      'The original Rogha crest combining the peace dove, English serif, and Pashto calligraphy.',
    imageUrl: '/images/rogha-logo.jpg',
    eventSlug: '',
    eventTitle: 'Community Identity',
    takenDate: '2026-11-01',
    featured: true,
    createdAt: SEED_NOW,
  },
];

const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'qazithekingston@gmail.com')
  .trim()
  .toLowerCase();

// Cache MongoDB connection across warm Vercel serverless invocations
interface GlobalMongoCache {
  client: MongoClient | null;
  db: Db | null;
  initPromise: Promise<void> | null;
  fallbackSessionSecret: string;
}

const g = globalThis as typeof globalThis & {__roghaMongo?: GlobalMongoCache};
if (!g.__roghaMongo) {
  g.__roghaMongo = {
    client: null,
    db: null,
    initPromise: null,
    fallbackSessionSecret: crypto.randomBytes(32).toString('hex'),
  };
}
const cache = g.__roghaMongo;

// In-memory fallback when MONGODB_URI is unset or unreachable
const memEvents = new Map<string, RoghaEvent>(
  INITIAL_EVENTS.map((ev) => [ev.slug, {...ev, formFields: ev.formFields.map((f) => ({...f}))}])
);
const memRegistrations = new Map<string, EventRegistration>();
const memGallery = new Map<string, GalleryPhoto>(
  INITIAL_GALLERY.map((item) => [item.id, {...item}])
);
const memImages = new Map<string, StoredImageRecord>();
let memSettings: SiteSettings = cloneDefaultSettings();
let memAdminAuth: AdminAuthRecord | null = null;

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 72);
}

const LEGACY_ASSET_URLS: Record<string, string> = {
  '/assets/aistudio/image.png_2f3f8311_a2763ca2.jpg': '/images/rogha-logo.jpg',
  '/assets/aistudio/image_d501bed8.png': '/images/event-poster.png',
};

function normalizeAssetUrl(s: string): string {
  return LEGACY_ASSET_URLS[s] || s;
}

function cleanUrlOrPath(value: unknown): string {
  const s = cleanText(value, 500);
  if (!s) return '';
  if (
    s.startsWith('/uploads/') ||
    s.startsWith('/images/') ||
    s.startsWith('/assets/') ||
    s.startsWith('/api/images/')
  ) {
    return normalizeAssetUrl(s);
  }
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

function cleanDateString(value: unknown): string {
  const s = cleanText(value, 20);
  if (!s) return '';
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

export function isValidImageFilename(name: unknown): name is string {
  return typeof name === 'string' && /^[a-f0-9-]{16,64}\.(jpg|png|webp)$/.test(name);
}

export const isValidScreenshotFilename = isValidImageFilename;

function sanitizeDbName(raw: string | undefined): string {
  const cleaned = (raw || '')
    .trim()
    .replace(/[\s/\\. "$*<>:|?]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 63);
  return cleaned || 'Rogha';
}

export function resolveDbConfig(raw: string | undefined): {
  dbName: string;
  legacyDbName: string | null;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) {
    return {dbName: 'Rogha', legacyDbName: null};
  }
  const sanitized = sanitizeDbName(trimmed);
  // If an env var was accidentally set to a full personal name with spaces or overly long name,
  // normalize the active database name to "Rogha" and preserve a pointer to migrate old data.
  if (/\s/.test(trimmed) || /^qazi_/i.test(sanitized)) {
    return {
      dbName: 'Rogha',
      legacyDbName: sanitized !== 'Rogha' ? sanitized : null,
    };
  }
  return {dbName: sanitized, legacyDbName: null};
}

const VALID_FIELD_TYPES = new Set<FormFieldType>(['text', 'email', 'phone', 'textarea', 'select']);

export function normalizeFormFields(raw: unknown): EventFormField[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_FORM_FIELDS.map((f) => ({...f, options: [...f.options]}));
  }
  const seen = new Set<string>();
  const out: EventFormField[] = [];

  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawLabel = cleanText(obj.label, 80);
    const label = rawLabel === 'University / Profession' ? 'Profession' : rawLabel;
    if (!label) continue;

    const rawType = typeof obj.type === 'string' ? obj.type : 'text';
    const type: FormFieldType = VALID_FIELD_TYPES.has(rawType as FormFieldType)
      ? (rawType as FormFieldType)
      : 'text';

    let id = cleanSlug(cleanText(obj.id, 48).replace(/_/g, '-')).replace(/-/g, '_');
    if (!id) {
      id = cleanSlug(label).replace(/-/g, '_') || `field_${out.length + 1}`;
    }
    if (seen.has(id)) {
      id = `${id}_${out.length + 1}`;
    }
    seen.add(id);

    const options =
      type === 'select' && Array.isArray(obj.options)
        ? obj.options
            .map((o) => cleanText(o, 60))
            .filter(Boolean)
            .slice(0, 20)
        : type === 'select' && typeof obj.options === 'string'
        ? obj.options
            .split(',')
            .map((o) => cleanText(o, 60))
            .filter(Boolean)
            .slice(0, 20)
        : [];

    out.push({
      id,
      label,
      type,
      required: obj.required === true,
      placeholder:
        cleanText(obj.placeholder, 100) === 'Student, researcher, reader...'
          ? 'Student, researcher, engineer, reader...'
          : cleanText(obj.placeholder, 100),
      options,
    });
  }

  return out;
}

export function isDbConnected(): boolean {
  return cache.db !== null;
}

export async function initStore(): Promise<void> {
  if (cache.db) return;
  if (cache.initPromise) return cache.initPromise;

  cache.initPromise = (async () => {
    const uri = process.env.MONGODB_URI?.trim();
    if (!uri) {
      return;
    }
    const {dbName, legacyDbName} = resolveDbConfig(process.env.MONGODB_DB_NAME);
    let client: MongoClient | null = null;
    try {
      client = new MongoClient(uri, {
        serverSelectionTimeoutMS: 15000,
        maxPoolSize: 5,
      });
      await client.connect();
      const db = client.db(dbName);
      await db.command({ping: 1});
      cache.client = client;
      cache.db = db;

      // One-time safe migration if data existed under a previously sanitized long DB name
      if (legacyDbName && legacyDbName !== dbName) {
        const targetHasEvents = (await db.collection('events').countDocuments()) > 0;
        const targetHasImages = (await db.collection('images').countDocuments()) > 0;
        if (!targetHasEvents && !targetHasImages) {
          const legacyDb = client.db(legacyDbName);
          const appCollections = [
            'events',
            'registrations',
            'gallery',
            'settings',
            'images',
            'admin_auth',
          ];
          for (const colName of appCollections) {
            const existingDocs = await legacyDb.collection(colName).find({}).toArray();
            if (existingDocs.length > 0) {
              await db.collection(colName).insertMany(existingDocs, {ordered: false}).catch(() => {});
            }
          }
        }
      }

      // Ensure indexes
      await db.collection<RoghaEvent>('events').createIndex({slug: 1}, {unique: true});
      await db.collection<EventRegistration>('registrations').createIndex({id: 1}, {unique: true});
      await db
        .collection<EventRegistration>('registrations')
        .createIndex({eventSlug: 1, createdAt: -1});
      await db.collection<EventRegistration>('registrations').createIndex({email: 1});
      await db.collection<EventRegistration>('registrations').createIndex({referenceCode: 1});
      await db.collection<GalleryPhoto>('gallery').createIndex({id: 1}, {unique: true});
      await db.collection<StoredImageRecord>('images').createIndex({filename: 1}, {unique: true});

      // Seed initial content only when events collection is completely empty
      const eventCount = await db.collection<RoghaEvent>('events').countDocuments();
      if (eventCount === 0) {
        await db.collection<RoghaEvent>('events').insertMany(INITIAL_EVENTS.map((e) => ({...e})));
      }
      const galleryCount = await db.collection<GalleryPhoto>('gallery').countDocuments();
      if (galleryCount === 0) {
        await db
          .collection<GalleryPhoto>('gallery')
          .insertMany(INITIAL_GALLERY.map((item) => ({...item})));
      }
      const existingSettings = await db
        .collection<{key: string} & SiteSettings>('settings')
        .findOne({key: 'site'});
      if (!existingSettings) {
        await db
          .collection<{key: string} & SiteSettings>('settings')
          .insertOne({key: 'site', ...DEFAULT_SITE_SETTINGS});
      }
    } catch (err) {
      console.error(
        'MongoDB connection failed, falling back to memory:',
        err instanceof Error ? err.message : err
      );
      if (client) {
        await client.close().catch(() => {});
      }
      cache.client = null;
      cache.db = null;
      cache.initPromise = null;
    }
  })();

  return cache.initPromise;
}

function stripMongoId<T extends Record<string, any>>(doc: T): Omit<T, '_id'> {
  const copy = {...doc};
  delete (copy as any)._id;
  return copy;
}

function hydrateEvent(raw: Record<string, any>): RoghaEvent {
  const clean = stripMongoId(raw) as Partial<RoghaEvent>;
  return {
    slug: clean.slug || '',
    title: clean.title || '',
    subtitle: clean.subtitle || '',
    speaker: clean.speaker || LEGACY_EVENT_SPEAKERS[clean.slug || ''] || '',
    shortDescription: clean.shortDescription || '',
    description: clean.description || '',
    date: clean.date || '',
    time: clean.time || '',
    venueName: clean.venueName || '',
    venueAddress: clean.venueAddress || '',
    coverImageUrl: normalizeAssetUrl(clean.coverImageUrl || ''),
    feeAmount: typeof clean.feeAmount === 'number' ? clean.feeAmount : 0,
    feeCurrency: clean.feeCurrency || 'PKR',
    paymentInstructions: clean.paymentInstructions || '',
    status: clean.status === 'done' ? 'done' : 'upcoming',
    registrationOpen: clean.registrationOpen === true,
    featured: clean.featured === true,
    formFields:
      Array.isArray(clean.formFields) && clean.formFields.length > 0
        ? normalizeFormFields(clean.formFields)
        : DEFAULT_FORM_FIELDS.map((f) => ({...f, options: [...f.options]})),
    createdAt: clean.createdAt || SEED_NOW,
    updatedAt: clean.updatedAt || SEED_NOW,
  };
}

function generateReferenceCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const bytes = crypto.randomBytes(4);
  for (let i = 0; i < 4; i++) {
    out += chars[bytes[i] % chars.length];
  }
  return `RG-${out}`;
}

function hydrateRegistration(raw: Record<string, any>): EventRegistration {
  const clean = stripMongoId(raw) as Partial<EventRegistration>;
  const answers: RegistrationAnswer[] = Array.isArray(clean.answers)
    ? clean.answers
        .filter((a) => a && typeof a === 'object')
        .map((a) => ({
          id: cleanText((a as any).id, 48),
          label: cleanText((a as any).label, 80),
          value: cleanText((a as any).value, 1000),
        }))
    : [];
  const id = clean.id || '';
  const fallbackCode = id ? `RG-${id.replace(/-/g, '').slice(0, 4).toUpperCase()}` : 'RG-0000';
  return {
    id,
    referenceCode: clean.referenceCode || fallbackCode,
    eventSlug: clean.eventSlug || '',
    eventTitle: clean.eventTitle || '',
    fullName: clean.fullName || '',
    email: clean.email || '',
    phone: clean.phone || '',
    note: clean.note || '',
    answers,
    paymentCategory:
      clean.paymentCategory === 'student' || clean.paymentCategory === 'regular'
        ? clean.paymentCategory
        : '',
    screenshotFile: clean.screenshotFile || '',
    studentIdFile: clean.studentIdFile || '',
    status:
      clean.status === 'approved' || clean.status === 'declined' ? clean.status : 'pending',
    createdAt: clean.createdAt || SEED_NOW,
    updatedAt: clean.updatedAt || SEED_NOW,
  };
}

function sortEvents(list: RoghaEvent[]): RoghaEvent[] {
  return [...list].sort((a, b) => {
    if (a.status !== b.status) return a.status === 'upcoming' ? -1 : 1;
    if (a.date && b.date) {
      return a.status === 'upcoming'
        ? a.date.localeCompare(b.date)
        : b.date.localeCompare(a.date);
    }
    if (a.date && !b.date) return -1;
    if (!a.date && b.date) return 1;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

// --- Image Storage (MongoDB + memory fallback; zero local disk writes) ---

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return null;
  const folder = (process.env.CLOUDINARY_FOLDER?.trim() || 'rogha').replace(/^\/+|\/+$/g, '');
  return {cloudName, apiKey, apiSecret, folder};
}

function cloudinarySignature(params: Record<string, string>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined && params[k] !== '')
    .map((k) => `${k}=${params[k]}`)
    .join('&');
  return crypto.createHash('sha1').update(toSign + apiSecret).digest('hex');
}

async function uploadToCloudinary(input: {
  buffer: Buffer;
  contentType: string;
}): Promise<string> {
  const cfg = cloudinaryConfig();
  if (!cfg) throw new Error('Cloudinary is not configured.');
  const timestamp = Math.floor(Date.now() / 1000);
  const params: Record<string, string> = {folder: cfg.folder, timestamp: String(timestamp)};
  const signature = cloudinarySignature(params, cfg.apiSecret);
  const url = `https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`;
  const boundary = '----rogha' + crypto.randomBytes(8).toString('hex');
  const parts: Buffer[] = [];
  const add = (name: string, val: string) => parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${val}\r\n`));
  add('file', `data:${input.contentType};base64,${input.buffer.toString('base64')}`);
  add('api_key', cfg.apiKey);
  add('timestamp', String(timestamp));
  add('folder', cfg.folder);
  add('signature', signature);
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  const payload = Buffer.concat(parts);
  const raw = await new Promise<{status: number; body: string}>((resolve, reject) => {
    const req = https.request(url, {method: 'POST', headers: {'Content-Type': `multipart/form-data; boundary=${boundary}`, 'Content-Length': payload.length}, timeout: 30000}, (res) => {
      let d = ''; res.on('data', (c) => (d += c)); res.on('end', () => resolve({status: res.statusCode || 0, body: d}));
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Cloudinary upload timed out')));
    req.write(payload); req.end();
  });

  let json: any = {};
  try { json = JSON.parse(raw.body); } catch {}
  if (raw.status < 200 || raw.status >= 300 || !json.secure_url) {
    throw new Error(json?.error?.message || 'Cloudinary upload failed.');
  }
  return String(json.secure_url);
}

function isCloudinaryUrl(value: string): boolean {
  return /^https?:\/\/res\.cloudinary\.com\//.test(value) || /^https?:\/\/[a-z0-9.-]*cloudinary\.com\//.test(value);
}

export async function saveImageAsset(input: {
  buffer: Buffer;
  contentType: string;
  ext: 'jpg' | 'png' | 'webp';
  visibility: 'public' | 'private';
}): Promise<string> {
  if (input.visibility === 'public' && cloudinaryConfig()) {
    return uploadToCloudinary(input);
  }
  await initStore();
  const filename = `${crypto.randomUUID()}.${input.ext}`;
  const record: StoredImageRecord = {
    filename,
    contentType: input.contentType,
    visibility: input.visibility,
    data: new Binary(input.buffer),
    createdAt: new Date().toISOString(),
  };
  if (cache.db) {
    await cache.db.collection<StoredImageRecord>('images').insertOne(record);
  } else {
    memImages.set(filename, record);
  }
  return filename;
}

export async function getImageAsset(
  filename: string,
  expectedVisibility: 'public' | 'private'
): Promise<{buffer: Buffer; contentType: string; redirectUrl?: string} | null> {
  await initStore();
  if (isCloudinaryUrl(filename)) {
    if (expectedVisibility === 'public') {
      return {buffer: Buffer.alloc(0), contentType: 'image/jpeg', redirectUrl: filename};
    }
    return null;
  }
  if (!isValidImageFilename(filename)) return null;
  let doc: StoredImageRecord | null = null;
  if (cache.db) {
    doc = await cache.db
      .collection<StoredImageRecord>('images')
      .findOne({filename, visibility: expectedVisibility});
  } else {
    const found = memImages.get(filename);
    if (found && found.visibility === expectedVisibility) doc = found;
  }
  if (!doc) return null;
  const buffer = Buffer.isBuffer(doc.data)
    ? doc.data
    : Buffer.from((doc.data as Binary).buffer);
  return {buffer, contentType: doc.contentType};
}

export async function deleteImageAsset(filename: string): Promise<void> {
  if (!filename) return;
  if (isCloudinaryUrl(filename)) {
    const cfg = cloudinaryConfig();
    if (!cfg) return;
    try {
      const m = filename.match(/\/image\/(?:upload|authenticated)\/(?:v\d+\/)?(.+)$/);
      if (!m) return;
      const publicId = m[1].replace(/\.[a-z0-9]+$/i, '');
      const timestamp = Math.floor(Date.now() / 1000);
      const type = filename.includes('/image/authenticated/') ? 'authenticated' : 'upload';
      const sig = cloudinarySignature({public_id: publicId, timestamp: String(timestamp)}, cfg.apiSecret);
      await new Promise<void>((resolve) => {
        const boundary = '----rogha' + crypto.randomBytes(8).toString('hex');
        const parts: Buffer[] = [];
        const add = (name: string, val: string) => parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${val}\r\n`));
        add('public_id', publicId); add('api_key', cfg.apiKey); add('timestamp', String(timestamp)); add('signature', sig);
        parts.push(Buffer.from(`--${boundary}--\r\n`));
        const payload = Buffer.concat(parts);
        const req = https.request(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/destroy`, {method:'POST', headers:{'Content-Type':`multipart/form-data; boundary=${boundary}`,'Content-Length':payload.length}, timeout:20000}, (res)=>{res.resume(); res.on('end',()=>resolve());});
        req.on('error',()=>resolve()); req.on('timeout',()=>{req.destroy(); resolve();});
        req.write(payload); req.end();
      });
    } catch {}
    return;
  }
  await initStore();
  if (!isValidImageFilename(filename)) return;
  if (cache.db) {
    await cache.db.collection<StoredImageRecord>('images').deleteOne({filename});
  } else {
    memImages.delete(filename);
  }
}

// --- Events ---

export async function listEvents(): Promise<RoghaEvent[]> {
  await initStore();
  if (cache.db) {
    const rows = await cache.db.collection('events').find({}).toArray();
    return sortEvents(rows.map((r) => hydrateEvent(r)));
  }
  return sortEvents(Array.from(memEvents.values()).map((e) => hydrateEvent(e)));
}

export async function getEventBySlug(slug: string): Promise<RoghaEvent | null> {
  await initStore();
  const safeSlug = cleanSlug(slug);
  if (!safeSlug) return null;
  if (cache.db) {
    const doc = await cache.db.collection('events').findOne({slug: safeSlug});
    return doc ? hydrateEvent(doc) : null;
  }
  const found = memEvents.get(safeSlug);
  return found ? hydrateEvent(found) : null;
}

function normalizeEventInput(raw: Record<string, unknown>, existing?: RoghaEvent): RoghaEvent {
  const now = new Date().toISOString();
  const title = cleanText(raw.title, 160);
  if (title.length < 2) {
    throw new Error('Please enter a title for the gathering.');
  }
  const desiredSlug = cleanSlug(typeof raw.slug === 'string' && raw.slug.trim() ? raw.slug : title);
  const slug = existing?.slug || desiredSlug || `event-${crypto.randomUUID().slice(0, 8)}`;

  const status: EventStatus = raw.status === 'done' ? 'done' : 'upcoming';
  const feeNum = Number(raw.feeAmount);
  const feeAmount =
    Number.isFinite(feeNum) && feeNum > 0 ? Math.min(Math.round(feeNum), 500000) : 0;

  const formFields =
    raw.formFields !== undefined
      ? normalizeFormFields(raw.formFields)
      : existing?.formFields
      ? normalizeFormFields(existing.formFields)
      : DEFAULT_FORM_FIELDS.map((f) => ({...f, options: [...f.options]}));

  return {
    slug,
    title,
    subtitle: cleanText(raw.subtitle, 160),
    speaker: cleanText(raw.speaker ?? existing?.speaker, 160),
    shortDescription: cleanText(raw.shortDescription, 400),
    description: cleanText(raw.description, 5000),
    date: cleanDateString(raw.date),
    time: cleanText(raw.time, 80),
    venueName: cleanText(raw.venueName, 160),
    venueAddress: cleanText(raw.venueAddress, 240),
    coverImageUrl: cleanUrlOrPath(raw.coverImageUrl),
    feeAmount,
    feeCurrency: cleanText(raw.feeCurrency, 8).toUpperCase() || 'PKR',
    paymentInstructions: cleanText(raw.paymentInstructions, 1200),
    status,
    registrationOpen: raw.registrationOpen === true,
    featured: raw.featured === true,
    formFields,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
}

export async function createEvent(raw: Record<string, unknown>): Promise<RoghaEvent> {
  await initStore();
  let event = normalizeEventInput(raw);
  const existing = await getEventBySlug(event.slug);
  if (existing) {
    event = {...event, slug: `${event.slug}-${crypto.randomUUID().slice(0, 4)}`};
  }
  if (cache.db) {
    await cache.db.collection<RoghaEvent>('events').insertOne({...event});
  } else {
    memEvents.set(event.slug, event);
  }
  return event;
}

export async function updateEvent(
  slug: string,
  raw: Record<string, unknown>
): Promise<RoghaEvent | null> {
  await initStore();
  const existing = await getEventBySlug(slug);
  if (!existing) return null;
  const merged: Record<string, unknown> = {...existing, ...raw, slug: existing.slug};
  const updated = normalizeEventInput(merged, existing);
  if (cache.db) {
    await cache.db.collection<RoghaEvent>('events').replaceOne({slug: existing.slug}, {...updated});
  } else {
    memEvents.set(existing.slug, updated);
  }
  return updated;
}

export async function deleteEvent(slug: string): Promise<boolean> {
  await initStore();
  const safeSlug = cleanSlug(slug);
  if (!safeSlug) return false;
  if (cache.db) {
    const res = await cache.db.collection<RoghaEvent>('events').deleteOne({slug: safeSlug});
    return res.deletedCount > 0;
  }
  return memEvents.delete(safeSlug);
}

// --- Registrations (dynamic custom form answers + private screenshot) ---

export async function createRegistration(input: {
  eventSlug: string;
  fullName?: unknown;
  email?: unknown;
  phone?: unknown;
  note?: unknown;
  answers?: unknown;
  paymentCategory?: unknown;
  screenshotFile?: unknown;
  studentIdFile?: unknown;
}): Promise<EventRegistration> {
  await initStore();
  const event = await getEventBySlug(input.eventSlug);
  if (!event) {
    throw new Error('Gathering not found.');
  }
  if (event.status !== 'upcoming' || !event.registrationOpen) {
    throw new Error('Registration is currently closed for this gathering.');
  }

  const rawAnswers =
    input.answers && typeof input.answers === 'object' && !Array.isArray(input.answers)
      ? (input.answers as Record<string, unknown>)
      : {};

  const fields =
    event.formFields.length > 0 ? event.formFields : DEFAULT_FORM_FIELDS;

  const collectedAnswers: RegistrationAnswer[] = [];
  let fullName = cleanText(input.fullName, 120);
  let email = cleanText(input.email, 160).toLowerCase();
  let phone = cleanText(input.phone, 40);
  let note = cleanText(input.note, 500);

  for (const field of fields) {
    const value = cleanText(rawAnswers[field.id], field.type === 'textarea' ? 1000 : 200);
    if (field.required && !value) {
      throw new Error(`Please fill in "${field.label}".`);
    }
    if (value && field.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      throw new Error(`Please enter a valid email for "${field.label}".`);
    }
    if (value && field.type === 'phone' && value.length < 7) {
      throw new Error(`Please enter a valid phone number for "${field.label}".`);
    }
    if (value && field.type === 'select' && field.options.length > 0 && !field.options.includes(value)) {
      throw new Error(`Please choose a valid option for "${field.label}".`);
    }

    if (value) {
      collectedAnswers.push({id: field.id, label: field.label, value});
    }

    // Keep top-level summary fields synced for clean admin display & CSV
    if (!fullName && (field.id === 'full_name' || /name/i.test(field.label)) && value) {
      fullName = value;
    }
    if (!email && field.type === 'email' && value) {
      email = value.toLowerCase();
    }
    if (!phone && field.type === 'phone' && value) {
      phone = value;
    }
    if (!note && (field.id === 'note' || field.type === 'textarea') && value) {
      note = value;
    }
  }

  // Fallback for legacy callers sending direct fullName/email/phone without answers map
  if (collectedAnswers.length === 0) {
    if (fullName.length < 2) throw new Error('Please enter your full name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error('Please enter a valid email address.');
    }
    if (phone.length < 7) throw new Error('Please enter a valid phone or WhatsApp number.');
    collectedAnswers.push(
      {id: 'full_name', label: 'Full name', value: fullName},
      {id: 'email', label: 'Email', value: email},
      {id: 'phone', label: 'Phone / WhatsApp', value: phone}
    );
    if (note) collectedAnswers.push({id: 'note', label: 'Note', value: note});
  } else if (!fullName) {
    fullName = collectedAnswers[0]?.value || 'Guest';
  }

  // Duplicate-registration guard: block repeat active (pending/approved) email for the same event.
  // Declined applicants may re-apply cleanly.
  if (email) {
    let existingActive: EventRegistration | null = null;
    if (cache.db) {
      const found = await cache.db.collection('registrations').findOne({
        eventSlug: event.slug,
        email,
        status: {$in: ['pending', 'approved']},
      });
      existingActive = found ? hydrateRegistration(found) : null;
    } else {
      for (const r of memRegistrations.values()) {
        if (
          r.eventSlug === event.slug &&
          r.email === email &&
          (r.status === 'pending' || r.status === 'approved')
        ) {
          existingActive = hydrateRegistration(r);
          break;
        }
      }
    }
    if (existingActive) {
      const statusLabel = existingActive.status === 'approved' ? 'Approved' : 'Pending review';
      throw new Error(
        `You already applied for this gathering (${statusLabel}, code ${existingActive.referenceCode}). Use "Check status" above to track it.`
      );
    }
  }

  const paymentCategory: PaymentCategory =
    input.paymentCategory === 'student'
      ? 'student'
      : input.paymentCategory === 'regular'
      ? 'regular'
      : '';
  const screenshotFile =
    typeof input.screenshotFile === 'string' ? input.screenshotFile.trim() : '';
  const studentIdFile =
    paymentCategory === 'student' && typeof input.studentIdFile === 'string'
      ? input.studentIdFile.trim()
      : '';

  if (event.feeAmount > 0 && !paymentCategory) {
    throw new Error('Please choose a payment category (Regular or Student).');
  }
  if (screenshotFile && !isValidImageFilename(screenshotFile)) {
    throw new Error('Invalid payment screenshot reference.');
  }
  if (studentIdFile && !isValidImageFilename(studentIdFile)) {
    throw new Error('Invalid student ID screenshot reference.');
  }
  if (event.feeAmount > 0 && !screenshotFile) {
    throw new Error('Please upload your payment screenshot before submitting.');
  }
  if (paymentCategory === 'student' && !studentIdFile) {
    throw new Error('Please upload your student ID screenshot before submitting.');
  }
  if (screenshotFile) {
    const exists = await getImageAsset(screenshotFile, 'private');
    if (!exists) {
      throw new Error('Uploaded payment screenshot could not be found. Please upload it again.');
    }
  }
  if (studentIdFile) {
    const exists = await getImageAsset(studentIdFile, 'private');
    if (!exists) {
      throw new Error('Uploaded student ID screenshot could not be found. Please upload it again.');
    }
  }

  const now = new Date().toISOString();
  const registration: EventRegistration = {
    id: crypto.randomUUID(),
    referenceCode: generateReferenceCode(),
    eventSlug: event.slug,
    eventTitle: event.title,
    fullName,
    email,
    phone,
    note,
    answers: collectedAnswers,
    paymentCategory,
    screenshotFile,
    studentIdFile,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  };

  if (cache.db) {
    await cache.db.collection<EventRegistration>('registrations').insertOne({...registration});
  } else {
    memRegistrations.set(registration.id, registration);
  }
  return registration;
}

export async function lookupRegistrationStatus(
  queryRaw: unknown
): Promise<RegistrationStatusLookupItem[]> {
  await initStore();
  const raw = cleanText(queryRaw, 160);
  if (raw.length < 4) {
    throw new Error('Please enter your email or pass code (e.g. RG-4K8P).');
  }

  const isEmail = raw.includes('@');
  const normalized = isEmail ? raw.toLowerCase() : raw.toUpperCase();

  let matches: EventRegistration[] = [];
  if (cache.db) {
    const filter = isEmail ? {email: normalized} : {referenceCode: normalized};
    const rows = await cache.db
      .collection('registrations')
      .find(filter)
      .sort({createdAt: -1})
      .limit(10)
      .toArray();
    matches = rows.map((r) => hydrateRegistration(r));
  } else {
    matches = Array.from(memRegistrations.values())
      .map((r) => hydrateRegistration(r))
      .filter((r) => (isEmail ? r.email === normalized : r.referenceCode === normalized))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 10);
  }

  const events = await listEvents();
  const eventMap = new Map(events.map((e) => [e.slug, e]));

  return matches.map((r) => {
    const ev = eventMap.get(r.eventSlug);
    return {
      referenceCode: r.referenceCode,
      eventSlug: r.eventSlug,
      eventTitle: r.eventTitle,
      fullName: r.fullName,
      status: r.status,
      date: ev?.date || '',
      time: ev?.time || '',
      venueName: ev?.venueName || '',
      createdAt: r.createdAt,
    };
  });
}

export async function listRegistrations(): Promise<EventRegistration[]> {
  await initStore();
  if (cache.db) {
    const rows = await cache.db
      .collection('registrations')
      .find({})
      .sort({createdAt: -1})
      .toArray();
    return rows.map((r) => hydrateRegistration(r));
  }
  return Array.from(memRegistrations.values())
    .map((r) => hydrateRegistration(r))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateRegistrationStatus(
  id: string,
  status: unknown
): Promise<EventRegistration | null> {
  await initStore();
  if (typeof id !== 'string' || !/^[a-f0-9-]{8,64}$/.test(id)) return null;
  if (status !== 'pending' && status !== 'approved' && status !== 'declined') {
    throw new Error('Invalid status.');
  }
  const updatedAt = new Date().toISOString();
  if (cache.db) {
    const result = await cache.db
      .collection('registrations')
      .findOneAndUpdate({id}, {$set: {status, updatedAt}}, {returnDocument: 'after'});
    return result ? hydrateRegistration(result) : null;
  }
  const existing = memRegistrations.get(id);
  if (!existing) return null;
  const updated: EventRegistration = {...existing, status, updatedAt};
  memRegistrations.set(id, updated);
  return updated;
}

export async function deleteRegistration(id: string): Promise<EventRegistration | null> {
  await initStore();
  if (typeof id !== 'string' || !/^[a-f0-9-]{8,64}$/.test(id)) return null;
  if (cache.db) {
    const doc = await cache.db.collection('registrations').findOneAndDelete({id});
    return doc ? hydrateRegistration(doc) : null;
  }
  const existing = memRegistrations.get(id) ?? null;
  if (existing) memRegistrations.delete(id);
  return existing;
}

// --- Gallery ---

function normalizeGalleryPhoto(photo: GalleryPhoto): GalleryPhoto {
  return {...photo, imageUrl: normalizeAssetUrl(photo.imageUrl)};
}

export async function listGallery(): Promise<GalleryPhoto[]> {
  await initStore();
  if (cache.db) {
    const rows = await cache.db.collection<GalleryPhoto>('gallery').find({}).sort({createdAt: -1}).toArray();
    return rows.map((r) => normalizeGalleryPhoto(stripMongoId(r) as GalleryPhoto));
  }
  return Array.from(memGallery.values())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(normalizeGalleryPhoto);
}

export async function createGalleryPhoto(raw: Record<string, unknown>): Promise<GalleryPhoto> {
  await initStore();
  const imageUrl = cleanUrlOrPath(raw.imageUrl);
  if (!imageUrl) {
    throw new Error('Please upload a valid photo.');
  }
  const title = cleanText(raw.title, 120) || 'Gathering photo';
  const photo: GalleryPhoto = {
    id: crypto.randomUUID(),
    title,
    caption: cleanText(raw.caption, 400),
    imageUrl,
    eventSlug: cleanSlug(cleanText(raw.eventSlug, 80)),
    eventTitle: cleanText(raw.eventTitle, 160),
    takenDate: cleanDateString(raw.takenDate),
    featured: raw.featured === true,
    createdAt: new Date().toISOString(),
  };
  if (cache.db) {
    await cache.db.collection<GalleryPhoto>('gallery').insertOne({...photo});
  } else {
    memGallery.set(photo.id, photo);
  }
  return photo;
}

export async function updateGalleryPhoto(
  id: string,
  raw: Record<string, unknown>
): Promise<GalleryPhoto | null> {
  await initStore();
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{4,64}$/.test(id)) return null;
  const patch: Partial<GalleryPhoto> = {};
  if (typeof raw.featured === 'boolean') patch.featured = raw.featured;
  if (typeof raw.title === 'string') patch.title = cleanText(raw.title, 120) || 'Gathering photo';
  if (typeof raw.caption === 'string') patch.caption = cleanText(raw.caption, 400);
  if (cache.db) {
    const res = await cache.db
      .collection<GalleryPhoto>('gallery')
      .findOneAndUpdate({id}, {$set: patch}, {returnDocument: 'after'});
    return res ? normalizeGalleryPhoto(stripMongoId(res) as GalleryPhoto) : null;
  }
  const existing = memGallery.get(id);
  if (!existing) return null;
  const updated = normalizeGalleryPhoto({...existing, ...patch});
  memGallery.set(id, updated);
  return updated;
}

export async function deleteGalleryPhoto(id: string): Promise<boolean> {
  await initStore();
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{4,64}$/.test(id)) return false;
  if (cache.db) {
    const res = await cache.db.collection<GalleryPhoto>('gallery').deleteOne({id});
    return res.deletedCount > 0;
  }
  return memGallery.delete(id);
}

// --- Settings ---

function cloneDefaultSettings(): SiteSettings {
  return {
    ...DEFAULT_SITE_SETTINGS,
    teamMembers: DEFAULT_SITE_SETTINGS.teamMembers.map((m) => ({...m})),
    collaborators: DEFAULT_SITE_SETTINGS.collaborators.map((c) => ({...c})),
  };
}

function normalizeTeamMembers(raw: unknown): TeamMember[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_SITE_SETTINGS.teamMembers.map((m) => ({...m}));
  }
  return raw.slice(0, 4).map((item) => {
    const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return {
      name: cleanText(obj.name, 120),
      role: cleanText(obj.role, 120),
      bio: cleanText(obj.bio, 600),
      imageUrl: cleanUrlOrPath(obj.imageUrl),
    };
  });
}

function normalizeCollaborators(raw: unknown): Collaborator[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_SITE_SETTINGS.collaborators.map((c) => ({...c}));
  }
  return raw
    .slice(0, 12)
    .map((item) => {
      const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
      return {
        name: cleanText(obj.name, 120),
        logoUrl: cleanUrlOrPath(obj.logoUrl),
        note: cleanText(obj.note, 160),
        url: cleanUrlOrPath(obj.url),
      };
    })
    .filter((c) => c.name || c.logoUrl);
}

export async function getSiteSettings(): Promise<SiteSettings> {
  await initStore();
  if (cache.db) {
    const doc = await cache.db
      .collection<{key: string} & SiteSettings>('settings')
      .findOne({key: 'site'});
    if (!doc) return cloneDefaultSettings();
    return {
      instagramUrl: cleanUrlOrPath(doc.instagramUrl) || DEFAULT_SITE_SETTINGS.instagramUrl,
      contactEmail: cleanText(doc.contactEmail, 160),
      contactPhone: cleanText(doc.contactPhone, 40),
      city: cleanText(doc.city, 120) || DEFAULT_SITE_SETTINGS.city,
      communityStatement:
        cleanText(doc.communityStatement, 500) || DEFAULT_SITE_SETTINGS.communityStatement,
      aboutParagraphs: cleanText(doc.aboutParagraphs, 3000) || DEFAULT_SITE_SETTINGS.aboutParagraphs,
      defaultPaymentNote: cleanText(doc.defaultPaymentNote, 500),
      teamMembers: normalizeTeamMembers(doc.teamMembers),
      collaborators: normalizeCollaborators(doc.collaborators),
    };
  }
  return {
    ...memSettings,
    teamMembers: normalizeTeamMembers(memSettings.teamMembers),
    collaborators: normalizeCollaborators(memSettings.collaborators),
  };
}

export async function saveSiteSettings(raw: Record<string, unknown>): Promise<SiteSettings> {
  await initStore();
  const next: SiteSettings = {
    instagramUrl: cleanUrlOrPath(raw.instagramUrl),
    contactEmail: cleanText(raw.contactEmail, 160),
    contactPhone: cleanText(raw.contactPhone, 40),
    city: cleanText(raw.city, 120) || 'Peshawar, Pakistan',
    communityStatement: cleanText(raw.communityStatement, 500),
    aboutParagraphs: cleanText(raw.aboutParagraphs, 3000),
    defaultPaymentNote: cleanText(raw.defaultPaymentNote, 500),
    teamMembers: normalizeTeamMembers(raw.teamMembers),
    collaborators: normalizeCollaborators(raw.collaborators),
  };
  if (cache.db) {
    await cache.db
      .collection<{key: string} & SiteSettings>('settings')
      .updateOne({key: 'site'}, {$set: {key: 'site', ...next}}, {upsert: true});
  } else {
    memSettings = next;
  }
  return next;
}

// --- Admin Authentication (stateless HMAC tokens, survives Vercel cold starts) ---

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function getSessionSigningSecret(): Promise<string> {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) return envSecret;

  await initStore();
  if (cache.db) {
    const existing = await cache.db
      .collection<SessionSecretRecord>('admin_auth')
      .findOne({key: 'session_secret'});
    if (existing?.secret) return existing.secret;
    const generated = crypto.randomBytes(32).toString('hex');
    await cache.db.collection<SessionSecretRecord>('admin_auth').updateOne(
      {key: 'session_secret'},
      {$setOnInsert: {key: 'session_secret', secret: generated, createdAt: new Date().toISOString()}},
      {upsert: true}
    );
    const saved = await cache.db
      .collection<SessionSecretRecord>('admin_auth')
      .findOne({key: 'session_secret'});
    return saved?.secret || generated;
  }
  return cache.fallbackSessionSecret;
}

async function issueSignedToken(email: string): Promise<string> {
  const secret = await getSessionSigningSecret();
  const payload = Buffer.from(
    JSON.stringify({email, exp: Date.now() + SESSION_TTL_MS}),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export async function verifySessionToken(
  authHeader: string | undefined
): Promise<{email: string} | null> {
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;

  try {
    const secret = await getSessionSigningSecret();
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(parts[0])
      .digest('base64url');
    const a = Buffer.from(parts[1], 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

    const decoded = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      email?: unknown;
      exp?: unknown;
    };
    if (typeof decoded.email !== 'string' || typeof decoded.exp !== 'number') return null;
    if (decoded.exp < Date.now()) return null;
    return {email: decoded.email};
  } catch {
    return null;
  }
}

async function getStoredAdminAuth(): Promise<AdminAuthRecord | null> {
  await initStore();
  if (cache.db) {
    const doc = await cache.db.collection<AdminAuthRecord>('admin_auth').findOne({key: 'primary'});
    return doc ? (stripMongoId(doc) as AdminAuthRecord) : null;
  }
  return memAdminAuth;
}

export async function getAuthStatus(): Promise<{
  needsSetup: boolean;
  configuredViaEnv: boolean;
  defaultEmail: string;
  dbConnected: boolean;
}> {
  await initStore();
  const configuredViaEnv = Boolean(process.env.ADMIN_PASSWORD?.trim());
  const stored = configuredViaEnv ? null : await getStoredAdminAuth();
  return {
    needsSetup: !configuredViaEnv && !stored,
    configuredViaEnv,
    defaultEmail: stored?.email || DEFAULT_ADMIN_EMAIL,
    dbConnected: isDbConnected(),
  };
}

export async function setupAdminAccount(
  emailRaw: unknown,
  passwordRaw: unknown
): Promise<{token: string; email: string}> {
  await initStore();
  if (process.env.ADMIN_PASSWORD?.trim()) {
    throw new Error('Admin login is already configured in server settings.');
  }
  const existing = await getStoredAdminAuth();
  if (existing) {
    throw new Error('Admin account has already been set up. Please sign in.');
  }

  const email = cleanText(emailRaw, 160).toLowerCase();
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new Error('Please enter a valid admin email address.');
  }
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const record: AdminAuthRecord = {
    key: 'primary',
    email,
    salt,
    hash: hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };

  if (cache.db) {
    const result = await cache.db
      .collection<AdminAuthRecord>('admin_auth')
      .updateOne({key: 'primary'}, {$setOnInsert: record}, {upsert: true});
    if (result.upsertedCount === 0) {
      throw new Error('Admin account has already been set up. Please sign in.');
    }
  } else {
    if (memAdminAuth) {
      throw new Error('Admin account has already been set up. Please sign in.');
    }
    memAdminAuth = record;
  }

  return {token: await issueSignedToken(email), email};
}

export async function loginAdmin(
  emailRaw: unknown,
  passwordRaw: unknown
): Promise<{token: string; email: string} | null> {
  await initStore();
  const email = cleanText(emailRaw, 160).toLowerCase();
  const password = typeof passwordRaw === 'string' ? passwordRaw : '';
  if (!email || !password) return null;

  const envPassword = process.env.ADMIN_PASSWORD?.trim();
  if (envPassword) {
    const emailMatches = safeEqualText(email, DEFAULT_ADMIN_EMAIL);
    const passwordMatches = safeEqualText(password, envPassword);
    if (!emailMatches || !passwordMatches) return null;
    return {token: await issueSignedToken(DEFAULT_ADMIN_EMAIL), email: DEFAULT_ADMIN_EMAIL};
  }

  const stored = await getStoredAdminAuth();
  if (!stored) return null;
  if (!safeEqualText(email, stored.email.toLowerCase())) return null;
  const candidateHash = hashPassword(password, stored.salt);
  if (!safeEqualHex(candidateHash, stored.hash)) return null;
  return {token: await issueSignedToken(stored.email), email: stored.email};
}
