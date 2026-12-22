import {useMemo, useState, type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Loader2,
  MapPin,
  Search,
} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {formatEventDate, formatFee, lookupRegistrationStatus} from '../lib/api';
import {RegistrationFormCard} from '../components/RegistrationFormCard';
import {DoveMark} from '../components/DoveMark';
import {SeoHead} from '../components/SeoHead';
import type {RegistrationStatusLookupItem} from '../types/rogha';

export function RegisterPage() {
  const {upcomingEvents, settings, loadingPublic} = useRogha();
  const [mode, setMode] = useState<'apply' | 'status'>('apply');
  const [selectedSlug, setSelectedSlug] = useState('');
  const [copied, setCopied] = useState(false);

  // Status checker state
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [lookupResults, setLookupResults] = useState<RegistrationStatusLookupItem[] | null>(null);

  const openEvents = useMemo(
    () => upcomingEvents.filter((ev) => ev.registrationOpen),
    [upcomingEvents]
  );

  const defaultEvent = useMemo(
    () => openEvents.find((ev) => ev.featured) ?? openEvents[0] ?? null,
    [openEvents]
  );

  const activeEvent = useMemo(
    () => openEvents.find((ev) => ev.slug === selectedSlug) ?? defaultEvent,
    [openEvents, selectedSlug, defaultEvent]
  );

  const seoTitle =
    mode === 'status'
      ? 'Check Registration Status | Rogha (روغه)'
      : activeEvent
      ? `Register for ${activeEvent.title} | Rogha`
      : 'Register for Gatherings | Rogha (روغه)';
  const seoDescription = activeEvent
    ? `Apply online for ${activeEvent.title} hosted by Rogha in Peshawar, or check your registration pass status using your email or pass code.`
    : "Register online for Rogha's upcoming tea debates, heritage walks, and discussions in Peshawar, or check an existing application status.";

  const handleCopyRegisterUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/register`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookingUp(true);
    try {
      const items = await lookupRegistrationStatus(lookupQuery.trim());
      setLookupResults(items);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Could not check status.');
      setLookupResults(null);
    } finally {
      setLookingUp(false);
    }
  };

  const statusBadge = (status: RegistrationStatusLookupItem['status']) => {
    if (status === 'approved') return 'border-[#BBD5B7] bg-[#EFF7EE] text-[#2E542B]';
    if (status === 'declined') return 'border-[#E6BEB8] bg-[#FBF0EE] text-[#963322]';
    return 'border-[#E5C59A] bg-[#FCF4E8] text-[#964918]';
  };

  const modeSwitcher = (
    <div className="mb-6 flex items-center justify-center gap-2">
      <button
        type="button"
        onClick={() => setMode('apply')}
        className={`min-h-[42px] rounded-[10px] px-5 text-sm font-semibold transition-colors ${
          mode === 'apply' ? 'clay-btn-primary' : 'clay-btn-secondary'
        }`}
      >
        Apply
      </button>
      <button
        type="button"
        onClick={() => setMode('status')}
        className={`min-h-[42px] rounded-[10px] px-5 text-sm font-semibold transition-colors ${
          mode === 'status' ? 'clay-btn-primary' : 'clay-btn-secondary'
        }`}
      >
        Check status
      </button>
    </div>
  );

  const statusView = (
    <div className="clay-surface p-6 sm:p-9">
      <div className="border-b border-[#DFD0B8] pb-4">
        <p className="text-xs font-semibold text-[#B86128]">Application tracker</p>
        <h1 className="mt-1 font-serif text-2xl sm:text-[28px] font-bold text-[#3D2112]">
          Check your status
        </h1>
        <p className="mt-1.5 text-sm text-[#5C3723]">
          Enter your email address or pass code (like <span className="font-mono font-semibold">RG-4K8P</span>).
        </p>
      </div>

      <form onSubmit={handleLookup} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          required
          value={lookupQuery}
          onChange={(e) => setLookupQuery(e.target.value)}
          placeholder="you@example.com or RG-XXXX"
          className="clay-input flex-1 px-3.5 py-2.5 text-sm text-[#3D2112] placeholder:text-[#96816D]"
        />
        <button
          type="submit"
          disabled={lookingUp}
          className="clay-btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 px-6 text-sm font-semibold whitespace-nowrap disabled:opacity-60"
        >
          {lookingUp ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          <span>Check</span>
        </button>
      </form>

      {lookupError ? (
        <p className="mt-3 text-xs font-medium text-[#963322]" role="alert">
          {lookupError}
        </p>
      ) : null}

      {lookupResults ? (
        <div className="mt-6 space-y-3">
          {lookupResults.length === 0 ? (
            <p className="rounded-[12px] border border-[#DFD0B8] bg-[#FAF5EC] p-4 text-sm text-[#755E4D]">
              No registration matched that email or pass code. Double-check spelling and try again.
            </p>
          ) : (
            lookupResults.map((item) => (
              <div
                key={item.referenceCode}
                className="rounded-[14px] border border-[#DFD0B8] bg-[#FAF5EC] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold tracking-wider text-[#3D2112]">
                    {item.referenceCode}
                  </span>
                  <span
                    className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold capitalize ${statusBadge(
                      item.status
                    )}`}
                  >
                    {item.status === 'pending' ? 'Pending review' : item.status}
                  </span>
                </div>

                <h2 className="mt-2 font-serif text-lg font-bold text-[#3D2112]">
                  {item.eventTitle}
                </h2>

                {item.status === 'approved' ? (
                  <div className="mt-2.5 space-y-1 text-xs text-[#2E542B]">
                    <p className="font-semibold">
                      Your seat is confirmed! Save pass code {item.referenceCode} for check-in.
                    </p>
                    <p className="text-[#5C3723]">
                      {[
                        item.date ? formatEventDate(item.date) : '',
                        item.time,
                        item.venueName,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                ) : item.status === 'declined' ? (
                  <p className="mt-2 text-xs text-[#963322]">
                    We could not verify this payment screenshot. You can switch to Apply and submit again with a clear screenshot.
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-[#755E4D]">
                    Organizers are reviewing your submission. Check back here or watch for a WhatsApp message.
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      ) : null}
    </div>
  );

  if (loadingPublic) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-16">
        <div className="clay-surface h-28 animate-pulse" />
        <div className="clay-surface mt-6 h-[420px] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-10 sm:px-6 sm:py-14">
      <SeoHead
        title={seoTitle}
        description={seoDescription.slice(0, 160)}
        canonicalPath="/register"
        imageUrl={activeEvent?.coverImageUrl || undefined}
      />
      {modeSwitcher}

      {mode === 'status' ? (
        statusView
      ) : !activeEvent ? (
        <div className="clay-surface p-10 text-center">
          <DoveMark className="mx-auto h-9 w-11 text-[#B86128]" />
          <h1 className="mt-5 font-serif text-3xl font-bold text-[#3D2112]">
            Registrations are closed right now
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#5C3723]">
            As soon as our next gathering opens for applications, the form will appear right here at{' '}
            <span className="font-semibold text-[#3D2112]">/register</span>. You can still check an
            existing application using the tab above.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/events"
              className="clay-btn-primary inline-flex min-h-[44px] items-center gap-2 px-6 text-sm font-semibold"
            >
              <span>Browse gatherings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={settings.instagramUrl || 'https://instagram.com/rogha_pk'}
              target="_blank"
              rel="noreferrer"
              className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-1.5 px-5 text-sm font-semibold"
            >
              <span>@rogha_pk</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      ) : (
        <>
          {openEvents.length > 1 ? (
            <div className="mb-5">
              <p className="mb-2 text-xs font-semibold text-[#755E4D]">Select a gathering</p>
              <div className="flex flex-wrap gap-2">
                {openEvents.map((ev) => {
                  const isSelected = ev.slug === activeEvent.slug;
                  return (
                    <button
                      key={ev.slug}
                      type="button"
                      onClick={() => setSelectedSlug(ev.slug)}
                      className={`min-h-[38px] rounded-[10px] border px-3.5 text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'border-[#B86128] bg-[#B86128] text-white'
                          : 'border-[#D6C3A5] bg-[#FAF5EC] text-[#5C3723] hover:border-[#B86128]'
                      }`}
                    >
                      {ev.title}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          <section className="clay-surface mb-6 p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {activeEvent.coverImageUrl ? (
                <img
                  src={activeEvent.coverImageUrl}
                  alt={activeEvent.title}
                  className="h-24 w-full shrink-0 rounded-[12px] bg-[#E8DAC2] object-cover sm:h-24 sm:w-28"
                />
              ) : null}

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#B86128]">
                    {activeEvent.subtitle || 'Upcoming gathering'}
                  </span>
                  <span className="text-xs font-semibold text-[#3D2112] tabular-nums">
                    {formatFee(activeEvent.feeAmount, activeEvent.feeCurrency)}
                  </span>
                </div>

                <h1 className="mt-1 font-serif text-xl sm:text-2xl font-bold leading-snug text-[#3D2112]">
                  {activeEvent.title}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C3723]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#B86128]" />
                    {activeEvent.date ? formatEventDate(activeEvent.date) : 'Date TBA'}
                  </span>
                  {activeEvent.time ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#B86128]" />
                      {activeEvent.time}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#B86128]" />
                    {activeEvent.venueName || 'Venue TBA'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DFD0B8] pt-3 text-xs">
              <Link
                to={`/events/${activeEvent.slug}`}
                className="font-semibold text-[#5C3723] hover:text-[#B86128]"
              >
                Read full event details
              </Link>
              <button
                type="button"
                onClick={handleCopyRegisterUrl}
                className="inline-flex items-center gap-1.5 font-semibold text-[#B86128] hover:text-[#3D2112]"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? 'Link copied' : 'Copy share link'}</span>
              </button>
            </div>
          </section>

          <RegistrationFormCard
            event={activeEvent}
            defaultPaymentNote={settings.defaultPaymentNote}
          />
        </>
      )}
    </div>
  );
}
