import type {
  EventRegistration,
  GalleryPhoto,
  RegistrationStatus,
  RegistrationStatusLookupItem,
  RoghaEvent,
  SiteSettings,
} from '../types/rogha';

// Held strictly in JS memory (never written to localStorage or sessionStorage)
let adminSessionToken: string | null = null;

export function setAdminToken(token: string | null): void {
  adminSessionToken = token;
}

export function getAdminToken(): string | null {
  return adminSessionToken;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {...extra};
  if (adminSessionToken) {
    headers.Authorization = `Bearer ${adminSessionToken}`;
  }
  return headers;
}

async function readJson<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as T & {error?: string};
  if (!response.ok) {
    throw new Error(data.error || 'Request failed. Please try again.');
  }
  return data;
}

// --- Formatting helpers (all tolerate empty optional dates/times/venues) ---

export function formatEventDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Date to be announced';
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortDate(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return 'Date TBA';
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatFee(amount: number, currency = 'PKR'): string {
  if (!amount || amount <= 0) return 'Free';
  return `${currency} ${amount.toLocaleString('en-US')}`;
}

export function formatRelativeDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

// --- Public API ---

export async function fetchPublicBootstrap(): Promise<{
  events: RoghaEvent[];
  gallery: GalleryPhoto[];
  settings: SiteSettings;
}> {
  const res = await fetch('/api/public/bootstrap');
  return readJson(res);
}

export async function fetchPublicEventBySlug(slug: string): Promise<RoghaEvent | null> {
  const res = await fetch(`/api/public/events/${encodeURIComponent(slug)}`);
  if (res.status === 404) return null;
  const data = await readJson<{event: RoghaEvent}>(res);
  return data.event;
}

export async function submitGuestRegistration(payload: {
  eventSlug: string;
  answers: Record<string, string>;
  paymentCategory: string;
  screenshotFile: string;
  studentIdFile: string;
}): Promise<{
  id: string;
  referenceCode: string;
  eventTitle: string;
  fullName: string;
  status: RegistrationStatus;
}> {
  const res = await fetch('/api/registrations', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload),
  });
  return readJson(res);
}

export async function lookupRegistrationStatus(
  query: string
): Promise<RegistrationStatusLookupItem[]> {
  const res = await fetch('/api/registrations/status', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({query}),
  });
  const data = await readJson<{results: RegistrationStatusLookupItem[]}>(res);
  return data.results;
}

/**
 * Formats Pakistani (03xx..., +92..., 0092...) and international phone numbers
 * into digits suitable for https://wa.me/<digits>?text=...
 */
export function normalizeWhatsAppNumber(rawPhone: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('92')) return digits;
  if (digits.startsWith('0') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.startsWith('3') && digits.length === 10) return `92${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phone);
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildRegistrationWhatsAppMessage(
  reg: EventRegistration,
  event: RoghaEvent | undefined,
  origin: string
): string {
  const name = reg.fullName || 'Guest';
  if (reg.status === 'approved') {
    const details = [
      `Pass Code: ${reg.referenceCode}`,
      event?.date ? `Date: ${formatEventDate(event.date)}` : '',
      event?.time ? `Time: ${event.time}` : '',
      event?.venueName ? `Venue: ${event.venueName}` : '',
    ].filter(Boolean);
    return [
      `Assalam-o-Alaikum ${name}!`,
      '',
      `Your registration for "${reg.eventTitle}" with Rogha (روغه) is APPROVED.`,
      ...details,
      '',
      'We look forward to seeing you there!',
    ].join('\n');
  }
  if (reg.status === 'declined') {
    return [
      `Assalam-o-Alaikum ${name},`,
      '',
      `We could not verify your registration for "${reg.eventTitle}" (Code: ${reg.referenceCode}).`,
      `Please reply here if you have questions, or re-apply at ${origin}/register with a clear payment screenshot.`,
    ].join('\n');
  }
  return [
    `Assalam-o-Alaikum ${name},`,
    '',
    `Thank you for applying to "${reg.eventTitle}" with Rogha (روغه).`,
    `Your application is currently pending review (Code: ${reg.referenceCode}).`,
  ].join('\n');
}

// --- Auth API ---

export async function fetchAuthStatus(): Promise<{
  needsSetup: boolean;
  configuredViaEnv: boolean;
  defaultEmail: string;
  dbConnected: boolean;
}> {
  const res = await fetch('/api/auth/status');
  return readJson(res);
}

export async function setupAdmin(
  email: string,
  password: string
): Promise<{token: string; email: string}> {
  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({email, password}),
  });
  return readJson(res);
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{token: string; email: string}> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({email, password}),
  });
  return readJson(res);
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    headers: authHeaders(),
  }).catch(() => {});
  adminSessionToken = null;
}

// --- Admin API ---

export async function fetchAdminBootstrap(): Promise<{
  events: RoghaEvent[];
  registrations: EventRegistration[];
  gallery: GalleryPhoto[];
  settings: SiteSettings;
  dbConnected: boolean;
}> {
  const res = await fetch('/api/admin/bootstrap', {headers: authHeaders()});
  return readJson(res);
}

export async function adminCreateEvent(payload: Partial<RoghaEvent>): Promise<RoghaEvent> {
  const res = await fetch('/api/admin/events', {
    method: 'POST',
    headers: authHeaders({'Content-Type': 'application/json'}),
    body: JSON.stringify(payload),
  });
  const data = await readJson<{event: RoghaEvent}>(res);
  return data.event;
}

export async function adminUpdateEvent(
  slug: string,
  payload: Partial<RoghaEvent>
): Promise<RoghaEvent> {
  const res = await fetch(`/api/admin/events/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    headers: authHeaders({'Content-Type': 'application/json'}),
    body: JSON.stringify(payload),
  });
  const data = await readJson<{event: RoghaEvent}>(res);
  return data.event;
}

export async function adminDeleteEvent(slug: string): Promise<void> {
  const res = await fetch(`/api/admin/events/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await readJson(res);
}

export async function adminUpdateRegistrationStatus(
  id: string,
  status: RegistrationStatus
): Promise<EventRegistration> {
  const res = await fetch(`/api/admin/registrations/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders({'Content-Type': 'application/json'}),
    body: JSON.stringify({status}),
  });
  const data = await readJson<{registration: EventRegistration}>(res);
  return data.registration;
}

export async function adminDeleteRegistration(id: string): Promise<void> {
  const res = await fetch(`/api/admin/registrations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await readJson(res);
}

export async function fetchProtectedScreenshotBlob(filename: string): Promise<Blob> {
  const res = await fetch(`/api/admin/screenshots/${encodeURIComponent(filename)}`, {
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error('Could not load screenshot.');
  }
  return res.blob();
}

export async function adminCreateGalleryPhoto(payload: {
  title: string;
  caption: string;
  imageUrl: string;
  eventSlug: string;
  eventTitle: string;
  takenDate: string;
  featured: boolean;
}): Promise<GalleryPhoto> {
  const res = await fetch('/api/admin/gallery', {
    method: 'POST',
    headers: authHeaders({'Content-Type': 'application/json'}),
    body: JSON.stringify(payload),
  });
  const data = await readJson<{photo: GalleryPhoto}>(res);
  return data.photo;
}

export async function adminUpdateGalleryPhoto(
  id: string,
  payload: Partial<Pick<GalleryPhoto, 'title' | 'caption' | 'featured'>>
): Promise<GalleryPhoto> {
  const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders({'Content-Type': 'application/json'}),
    body: JSON.stringify(payload),
  });
  const data = await readJson<{photo: GalleryPhoto}>(res);
  return data.photo;
}

export async function adminDeleteGalleryPhoto(id: string): Promise<void> {
  const res = await fetch(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  await readJson(res);
}

export async function adminSaveSettings(settings: SiteSettings): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: authHeaders({'Content-Type': 'application/json'}),
    body: JSON.stringify(settings),
  });
  const data = await readJson<{settings: SiteSettings}>(res);
  return data.settings;
}

export function exportRegistrationsCsv(
  rows: EventRegistration[],
  filename = 'rogha-registrations.csv'
): void {
  const customLabels: string[] = [];
  for (const r of rows) {
    for (const a of r.answers || []) {
      if (a.label && !customLabels.includes(a.label)) {
        customLabels.push(a.label);
      }
    }
  }
  const categoryLabel = (value: string) =>
    value === 'student' ? 'Student' : value === 'regular' ? 'Regular' : '';
  const baseHeaders = [
    'Pass Code',
    'Event',
    'Status',
    'Category',
    'Payment screenshot',
    'Student ID screenshot',
    'Submitted',
  ];
  const allHeaders =
    customLabels.length > 0
      ? [...baseHeaders, ...customLabels]
      : [
          'Pass Code',
          'Event',
          'Name',
          'Email',
          'Phone',
          'Category',
          'Status',
          'Note',
          'Payment screenshot',
          'Student ID screenshot',
          'Submitted',
        ];

  const escapeCsv = (val: string) => `"${String(val || '').replaceAll('"', '""')}"`;

  const lines = [
    allHeaders.map(escapeCsv).join(','),
    ...rows.map((r) => {
      if (customLabels.length > 0) {
        const answerMap = new Map((r.answers || []).map((a) => [a.label, a.value]));
        return [
          r.referenceCode,
          r.eventTitle,
          r.status,
          categoryLabel(r.paymentCategory),
          r.screenshotFile ? 'Yes' : 'No',
          r.studentIdFile ? 'Yes' : 'No',
          r.createdAt,
          ...customLabels.map((lbl) => answerMap.get(lbl) || ''),
        ]
          .map(escapeCsv)
          .join(',');
      }
      return [
        r.referenceCode,
        r.eventTitle,
        r.fullName,
        r.email,
        r.phone,
        categoryLabel(r.paymentCategory),
        r.status,
        r.note,
        r.screenshotFile ? 'Yes' : 'No',
        r.studentIdFile ? 'Yes' : 'No',
        r.createdAt,
      ]
        .map(escapeCsv)
        .join(',');
    }),
  ];
  const blob = new Blob([lines.join('\n')], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
