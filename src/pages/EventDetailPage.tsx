import {useEffect, useState} from 'react';
import {Link, useLocation, useParams} from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Copy,
  MapPin,
  Mic,
  Share2,
} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {
  fetchPublicEventBySlug,
  formatEventDate,
  formatFee,
  formatShortDate,
} from '../lib/api';
import {EditorialCover, SectionDivider} from '../components/DoveMark';
import {RegistrationFormCard} from '../components/RegistrationFormCard';
import {SeoHead} from '../components/SeoHead';
import type {RoghaEvent} from '../types/rogha';

export function EventDetailPage() {
  const {slug = ''} = useParams();
  const location = useLocation();
  const {events, gallery, settings} = useRogha();

  const cached = events.find((e) => e.slug === slug) ?? null;
  const [event, setEvent] = useState<RoghaEvent | null>(cached);
  const [loading, setLoading] = useState(!cached);
  const [notFound, setNotFound] = useState(false);

  // Clean tab switcher so the form is prominent instead of stuck at the bottom edge
  const [activeView, setActiveView] = useState<'details' | 'register'>(
    location.hash === '#register' ? 'register' : 'details'
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (location.hash === '#register') {
      setActiveView('register');
    }
  }, [location.hash]);

  useEffect(() => {
    let active = true;
    async function load() {
      const fresh = await fetchPublicEventBySlug(slug).catch(() => null);
      if (!active) return;
      if (!fresh) {
        setNotFound(true);
        setEvent(null);
      } else {
        setEvent(fresh);
        setNotFound(false);
      }
      setLoading(false);
    }
    if (!cached) setLoading(true);
    void load();
    return () => {
      active = false;
    };
  }, [slug, cached]);

  const pageUrl = `${window.location.origin}/events/${slug}`;
  const eventDescription = event
    ? [
        event.date ? formatEventDate(event.date) : '',
        event.venueName || 'Peshawar',
        event.shortDescription || event.description.slice(0, 140),
      ]
        .filter(Boolean)
        .join(' · ')
        .slice(0, 160)
    : 'Explore gathering details, venue, schedule, and registration hosted by Rogha in Peshawar.';
  const eventJsonLd = event
    ? {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: event.title,
        description: event.shortDescription || event.description.slice(0, 240) || eventDescription,
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        eventStatus:
          event.status === 'upcoming'
            ? 'https://schema.org/EventScheduled'
            : 'https://schema.org/EventCompleted',
        ...(event.date ? {startDate: event.date} : {}),
        image: event.coverImageUrl
          ? [
              event.coverImageUrl.startsWith('http')
                ? event.coverImageUrl
                : `${window.location.origin}${event.coverImageUrl}`,
            ]
          : [`${window.location.origin}/og-image.jpg`],
        location: {
          '@type': 'Place',
          name: event.venueName || 'Peshawar',
          address: {
            '@type': 'PostalAddress',
            streetAddress: event.venueAddress || event.venueName || 'Peshawar',
            addressLocality: 'Peshawar',
            addressRegion: 'Khyber Pakhtunkhwa',
            addressCountry: 'PK',
          },
        },
        organizer: {
          '@type': 'Organization',
          name: 'Rogha (روغه)',
          url: window.location.origin,
        },
        offers: {
          '@type': 'Offer',
          price: String(event.feeAmount || 0),
          priceCurrency: event.feeCurrency || 'PKR',
          availability:
            event.status === 'upcoming' && event.registrationOpen
              ? 'https://schema.org/InStock'
              : 'https://schema.org/SoldOut',
          url:
            event.status === 'upcoming' && event.registrationOpen
              ? `${window.location.origin}/register`
              : pageUrl,
        },
      }
    : undefined;

  const handleCopyShareLink = async () => {
    const shareUrl =
      event?.status === 'upcoming' && event.registrationOpen
        ? `${window.location.origin}/register`
        : window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleShareWhatsApp = () => {
    if (!event) return;
    const shareUrl =
      event.status === 'upcoming' && event.registrationOpen
        ? `${window.location.origin}/register`
        : window.location.href;
    const parts = [
      `${event.title} | Rogha (روغه)`,
      event.date ? formatEventDate(event.date) : '',
      event.venueName || '',
      shareUrl,
    ].filter(Boolean);
    const anchor = document.createElement('a');
    anchor.href = `https://wa.me/?text=${encodeURIComponent(parts.join('\n'))}`;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-16">
        <div className="h-5 w-28 animate-pulse rounded-lg bg-[#E8DAC2]" />
        <div className="mt-6 h-12 w-2/3 animate-pulse rounded-xl bg-[#E8DAC2]" />
        <div className="mt-8 aspect-[16/9] animate-pulse rounded-[18px] bg-[#E8DAC2]" />
      </div>
    );
  }

  if (notFound || !event) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24">
        <div className="clay-surface p-10 text-center">
          <p className="font-pashto text-2xl text-[#B86128]" dir="rtl">
            روغه
          </p>
          <h1 className="mt-3 font-serif text-3xl font-bold text-[#3D2112]">
            Gathering not found
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#5C3723]">
            This announcement may have been removed or moved.
          </p>
          <Link
            to="/events"
            className="clay-btn-primary mt-8 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to gatherings</span>
          </Link>
        </div>
      </div>
    );
  }

  const isUpcoming = event.status === 'upcoming';
  const showForm = isUpcoming && event.registrationOpen;
  const eventPhotos = gallery.filter((p) => p.eventSlug === event.slug);
  const descriptionParagraphs = (event.description || event.shortDescription)
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-4xl px-5 py-10 sm:px-6 lg:py-14">
      <SeoHead
        title={`${event.title} | Rogha (روغه)`}
        description={eventDescription}
        canonicalPath={`/events/${event.slug}`}
        imageUrl={event.coverImageUrl || undefined}
        type="article"
        jsonLd={eventJsonLd}
      />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#DFD0B8] pb-4">
        <Link
          to="/events"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#5C3723] transition-colors hover:text-[#B86128]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All gatherings</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="clay-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs font-semibold"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#3D583E]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'Link copied' : showForm ? 'Copy /register' : 'Copy link'}</span>
          </button>
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="clay-btn-secondary inline-flex min-h-[38px] items-center gap-1.5 px-3.5 text-xs font-semibold"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Header */}
      <header className="mt-8">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#755E4D]">
          <span className={showForm ? 'font-semibold text-[#B86128]' : ''}>
            {isUpcoming ? (event.registrationOpen ? 'Registrations open' : 'Upcoming') : 'Past event'}
          </span>
          {event.date ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{formatShortDate(event.date)}</span>
            </>
          ) : null}
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatFee(event.feeAmount, event.feeCurrency)}</span>
        </div>

        <h1 className="mt-2.5 font-serif text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.1] text-[#3D2112]">
          {event.title}
        </h1>
        {event.subtitle ? (
          <p className="mt-2 font-serif text-lg sm:text-xl italic text-[#5C3723]">
            {event.subtitle}
          </p>
        ) : null}
        {event.speaker ? (
          <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#B86128]">
            <Mic className="h-4 w-4 shrink-0" />
            <span>With {event.speaker}</span>
          </p>
        ) : null}

        {/* Compact horizontal info strip */}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm text-[#5C3723]">
          <span className="inline-flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#B86128]" />
            <span>{event.date ? formatEventDate(event.date) : 'Date TBA'}</span>
          </span>
          {event.time ? (
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#B86128]" />
              <span>{event.time}</span>
            </span>
          ) : null}
          <span className="inline-flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#B86128]" />
            <span>
              {event.venueName || 'Venue TBA'}
              {event.venueAddress ? `, ${event.venueAddress}` : ''}
            </span>
          </span>
        </div>

        {/* Clean Tab Bar: switch smoothly between Details and Application Form */}
        {showForm ? (
          <div className="mt-8 flex flex-wrap items-center gap-3 border-b border-[#DFD0B8] pb-4">
            <button
              type="button"
              onClick={() => setActiveView('details')}
              className={`min-h-[42px] rounded-[10px] px-5 text-sm font-semibold transition-colors ${
                activeView === 'details'
                  ? 'clay-btn-primary'
                  : 'clay-btn-secondary'
              }`}
            >
              Details
            </button>
            <button
              type="button"
              onClick={() => setActiveView('register')}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-[10px] px-5 text-sm font-semibold transition-colors ${
                activeView === 'register'
                  ? 'clay-btn-primary'
                  : 'clay-btn-secondary'
              }`}
            >
              <span>Register now</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </header>

      {/* Active View: Centerpiece Application Form OR Full Details */}
      {showForm && activeView === 'register' ? (
        <div className="mx-auto mt-8 max-w-2xl">
          <RegistrationFormCard
            event={event}
            defaultPaymentNote={settings.defaultPaymentNote}
          />
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {event.coverImageUrl ? (
            <EditorialCover
              imageUrl={event.coverImageUrl}
              title={event.title}
              subtitle={event.subtitle}
              dateLabel={event.date ? formatShortDate(event.date) : ''}
              variant="copper"
              aspectClassName="aspect-[16/9] max-h-[460px] w-full"
            />
          ) : null}

          {descriptionParagraphs.length > 0 ? (
            <div className="clay-surface p-7 sm:p-9">
              <h2 className="font-serif text-2xl font-bold text-[#3D2112]">About this gathering</h2>
              <div className="mt-4 space-y-4 text-[16px] leading-[1.82] text-[#5C3723]">
                {descriptionParagraphs.map((para, idx) => (
                  <p key={idx} className={idx === 0 ? 'drop-cap' : ''}>
                    {para}
                  </p>
                ))}
              </div>
            </div>
          ) : null}

          {showForm ? (
            <div className="clay-surface flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center sm:p-7">
              <div>
                <h3 className="font-serif text-xl font-bold text-[#3D2112]">
                  Ready to join?
                </h3>
                <p className="mt-1 text-sm text-[#5C3723]">
                  Open the application form to submit your details
                  {event.feeAmount > 0 ? ' and payment screenshot.' : '.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveView('register');
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }}
                className="clay-btn-primary inline-flex min-h-[46px] shrink-0 items-center gap-2 px-6 text-sm font-semibold whitespace-nowrap"
              >
                <span>Open registration form</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="clay-surface p-6 text-sm text-[#755E4D]">
              {!isUpcoming
                ? 'This past event has concluded. Explore upcoming announcements or revisit its photo album.'
                : 'Registrations are currently closed for this gathering. Check back soon.'}
            </div>
          )}
        </div>
      )}

      {eventPhotos.length > 0 ? (
        <>
          <SectionDivider className="my-14" />
          <section>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D2112]">
                Photos from this past event
              </h2>
              {!isUpcoming ? (
                <Link
                  to={`/gallery?album=${encodeURIComponent(event.slug)}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B86128] transition-colors hover:text-[#3D2112]"
                >
                  <span>Open full album</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
            </div>
            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {eventPhotos.map((photo) => (
                <figure
                  key={photo.id}
                  className="clay-surface clay-card-hover group flex h-full flex-col overflow-hidden p-3"
                >
                  <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[12px] bg-[#E8DAC2]">
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                  <figcaption className="line-clamp-1 px-1 pb-1 pt-3 font-serif text-base font-bold text-[#3D2112]">
                    {photo.title}
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}
