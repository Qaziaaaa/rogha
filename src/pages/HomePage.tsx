import {Link} from 'react-router-dom';
import {ArrowRight, ArrowUpRight, Calendar, MapPin} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {formatEventDate, formatFee, formatShortDate} from '../lib/api';
import {DoveMark, EditorialCover} from '../components/DoveMark';
import {
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_TITLE,
  SeoHead,
} from '../components/SeoHead';

export function HomePage() {
  const {featuredUpcoming, doneEvents, gallery, settings, loadingPublic} = useRogha();

  const selectedDone = doneEvents.slice(0, 3);
  const livePreview = gallery.filter((p) => p.featured).slice(0, 3);
  const galleryPreview = livePreview.length > 0 ? livePreview : gallery.slice(0, 3);

  const hasFeaturedDate = Boolean(
    featuredUpcoming?.date && /^\d{4}-\d{2}-\d{2}$/.test(featuredUpcoming.date)
  );

  return (
    <div className="mx-auto max-w-[1200px] px-6 lg:px-8">
      <SeoHead
        title={DEFAULT_SITE_TITLE}
        description={DEFAULT_SITE_DESCRIPTION}
        canonicalPath="/"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Rogha (روغه)',
          alternateName: ['Rogha', 'روغه'],
          url: window.location.origin,
          description: DEFAULT_SITE_DESCRIPTION,
        }}
      />
      {/* 1. Editorial Community Salon Masthead Hero */}
      <section className="hero-stage relative isolate pb-12 pt-16 md:pb-16 md:pt-12 lg:pb-20 lg:pt-16">
        <div className="relative">
          <div aria-hidden="true" className="hero-ornaments">
          <div className="hero-halo" />
          <img
            src="/assets/hero/bab-e-khyber.webp"
            alt=""
            width={760}
            height={543}
            draggable={false}
            decoding="async"
            className="hero-ornament hero-ornament--archway"
          />
          <img
            src="/assets/hero/heritage-lantern.webp"
            alt=""
            width={242}
            height={460}
            draggable={false}
            decoding="async"
            className="hero-ornament hero-ornament--lantern"
          />
          <img
            src="/assets/hero/vintage-book.webp"
            alt=""
            width={680}
            height={551}
            draggable={false}
            decoding="async"
            className="hero-ornament hero-ornament--book"
          />
          <img
            src="/assets/hero/kahwa-teapot.webp"
            alt=""
            width={640}
            height={587}
            draggable={false}
            decoding="async"
            className="hero-ornament hero-ornament--teapot"
          />
          </div>

          <div className="relative z-10 mx-auto max-w-4xl text-center">
          <div className="flex items-center justify-center gap-4 text-xs font-medium tracking-[0.06em] text-[#755E4D]">
            <span className="hidden h-px w-12 bg-[#D6C3A5] sm:block" aria-hidden="true" />
            <span className="font-pashto text-lg font-semibold tracking-normal text-[#B86128]" dir="rtl">
              روغه
            </span>
            <span aria-hidden="true">·</span>
            <span className="uppercase">{settings.city || 'Peshawar, Pakistan'}</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden uppercase lg:inline">A Community Club of Intellectuals</span>
            <span className="hidden h-px w-12 bg-[#D6C3A5] sm:block" aria-hidden="true" />
          </div>

          <h1 className="mt-7 font-serif text-[clamp(2.45rem,5.4vw,4.35rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#3D2112]">
            Conversations worth
            <br className="hidden sm:block" />{' '}
            <span className="italic font-normal text-[#B86128]">gathering</span> for.
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-[16px] leading-[1.78] text-[#5C3723] sm:text-[17px]">
            Discover. Learn. Connect. An independent club in Peshawar bringing curious people
            together over tea debates, heritage walks, and honest conversation.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={featuredUpcoming?.registrationOpen ? '/register' : '/events'}
              className="clay-btn-primary inline-flex min-h-[48px] items-center gap-2.5 px-7 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>
                {featuredUpcoming && featuredUpcoming.registrationOpen
                  ? 'Register now'
                  : 'Explore gatherings'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/about"
              className="clay-btn-secondary inline-flex min-h-[48px] items-center gap-2 px-6 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>About the club</span>
            </Link>
          </div>
        </div>
        </div>

        {/* Horizontal Salon Dispatch Bar */}
        <div className="relative z-10 mx-auto mt-28 max-w-4xl sm:mt-16 lg:mt-12">
          {loadingPublic ? (
            <div className="clay-surface h-[98px] animate-pulse" />
          ) : featuredUpcoming ? (
            <div className="clay-surface flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-7">
              <div className="flex items-center gap-5">
                <div className="clay-surface-copper flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center rounded-[14px] text-center text-[#FFF8EE]">
                  {hasFeaturedDate ? (
                    <>
                      <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#FFE6CE]">
                        {new Date(`${featuredUpcoming.date}T12:00:00Z`).toLocaleDateString('en-US', {
                          month: 'short',
                          timeZone: 'UTC',
                        })}
                      </span>
                      <span className="font-serif text-2xl font-bold leading-none tabular-nums">
                        {new Date(`${featuredUpcoming.date}T12:00:00Z`).toLocaleDateString('en-US', {
                          day: '2-digit',
                          timeZone: 'UTC',
                        })}
                      </span>
                    </>
                  ) : (
                    <>
                      <Calendar className="h-5 w-5 text-[#FFE6CE]" />
                      <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.06em]">
                        TBA
                      </span>
                    </>
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#755E4D]">
                    <span className="font-semibold text-[#B86128]">Next gathering</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatFee(featuredUpcoming.feeAmount, featuredUpcoming.feeCurrency)}
                    </span>
                  </div>
                  <h2 className="mt-1 font-serif text-xl font-bold leading-snug text-[#3D2112]">
                    <Link
                      to={`/events/${featuredUpcoming.slug}`}
                      className="transition-colors hover:text-[#B86128]"
                    >
                      {featuredUpcoming.title}
                    </Link>
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5C3723]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#B86128]" />
                      {formatEventDate(featuredUpcoming.date)}
                      {featuredUpcoming.time ? ` · ${featuredUpcoming.time}` : ''}
                    </span>
                    {featuredUpcoming.venueName ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#B86128]" />
                        {featuredUpcoming.venueName}
                      </span>
                    ) : null}
                  </p>
                </div>
              </div>

              <div className="flex w-full items-center justify-between gap-4 border-t border-[#DFD0B8] pt-4 sm:w-auto sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <span className="text-xs font-medium text-[#755E4D] whitespace-nowrap">
                  {featuredUpcoming.registrationOpen ? 'Registrations open' : 'Announcement'}
                </span>
                <Link
                  to={
                    featuredUpcoming.registrationOpen
                      ? '/register'
                      : `/events/${featuredUpcoming.slug}`
                  }
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B86128] transition-colors hover:text-[#3D2112] whitespace-nowrap shrink-0"
                >
                  <span>{featuredUpcoming.registrationOpen ? 'Register' : 'View details'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="clay-surface grid grid-cols-1 divide-y divide-[#DFD0B8] px-6 py-5 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-8 sm:py-6">
              <div className="pb-4 sm:pb-0 sm:pr-6">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#B86128]">
                  Next session
                </p>
                <p className="mt-1 font-serif text-base font-bold text-[#3D2112]">
                  Announced ahead of gathering
                </p>
                <p className="mt-0.5 text-xs text-[#755E4D]">
                  Registrations open online here
                </p>
              </div>

              <div className="py-4 sm:px-6 sm:py-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#B86128]">
                  Signature series
                </p>
                <p className="mt-1 font-serif text-base font-bold text-[#3D2112]">
                  Tea debates &amp; heritage walks
                </p>
                <p className="mt-0.5 text-xs text-[#755E4D]">
                  Across cafés &amp; Androon-e-Shehar
                </p>
              </div>

              <div className="pt-4 sm:flex sm:flex-col sm:justify-between sm:pl-6 sm:pt-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#B86128]">
                  Announcements
                </p>
                <a
                  href={settings.instagramUrl || 'https://instagram.com/rogha_pk'}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 font-serif text-base font-bold text-[#3D2112] transition-colors hover:text-[#B86128]"
                >
                  <span>@rogha_pk</span>
                  <ArrowUpRight className="h-4 w-4 text-[#B86128]" />
                </a>
                <p className="mt-0.5 text-xs text-[#755E4D]">Follow on Instagram</p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. What Happens at Rogha */}
      <section className="py-12 md:py-16">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-[#B86128]">How we gather</p>
            <h2 className="mt-1.5 font-serif text-3xl sm:text-[34px] font-bold leading-[1.18] text-[#3D2112]">
              Built for honest conversation
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5C3723] transition-colors hover:text-[#B86128] whitespace-nowrap shrink-0"
          >
            <span>See all gatherings</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-3">
          <div className="clay-surface clay-card-hover flex h-full flex-col p-7">
            <span className="font-serif text-sm font-bold text-[#B86128] tabular-nums">01</span>
            <h3 className="mt-3 min-h-[3.4rem] font-serif text-xl font-bold leading-snug text-[#3D2112]">
              Social Gossip aur Ek Cup Chai
            </h3>
            <p className="mt-2.5 text-sm leading-[1.72] text-[#5C3723]">
              Afternoon debates around philosophy, governance, and the questions shaping everyday
              life, hosted over chai with thoughtful speakers.
            </p>
          </div>

          <div className="clay-surface clay-card-hover flex h-full flex-col p-7">
            <span className="font-serif text-sm font-bold text-[#B86128] tabular-nums">02</span>
            <h3 className="mt-3 min-h-[3.4rem] font-serif text-xl font-bold leading-snug text-[#3D2112]">
              Heritage Walks
            </h3>
            <p className="mt-2.5 text-sm leading-[1.72] text-[#5C3723]">
              Guided mornings walking historic Peshawar and Androon-e-Shehar with scholars and
              archaeologists uncovering forgotten stories.
            </p>
          </div>

          <div className="clay-surface clay-card-hover flex h-full flex-col p-7">
            <span className="font-serif text-sm font-bold text-[#B86128] tabular-nums">03</span>
            <h3 className="mt-3 min-h-[3.4rem] font-serif text-xl font-bold leading-snug text-[#3D2112]">
              Intimate Spaces
            </h3>
            <p className="mt-2.5 text-sm leading-[1.72] text-[#5C3723]">
              Cafes, courtyards, and quiet rooms instead of formal lecture halls, sized so everyone
              joins the table rather than just watching.
            </p>
          </div>
        </div>
      </section>

      {/* 3. Completed Gatherings */}
      {selectedDone.length > 0 ? (
        <section className="py-14">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#B86128]">Archive</p>
              <h2 className="mt-1.5 font-serif text-3xl sm:text-[34px] font-bold leading-[1.18] text-[#3D2112]">
                Past gatherings
              </h2>
            </div>
            <Link
              to="/events"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5C3723] transition-colors hover:text-[#B86128] whitespace-nowrap shrink-0"
            >
              <span>Complete archive</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-3">
            {selectedDone.map((event, idx) => (
              <article
                key={event.slug}
                className="clay-surface clay-card-hover group flex h-full flex-col p-5"
              >
                <Link to={`/events/${event.slug}`} className="block shrink-0">
                  <EditorialCover
                    imageUrl={event.coverImageUrl}
                    title={event.title}
                    dateLabel={event.date ? formatShortDate(event.date) : 'Completed'}
                    variant={idx % 2 === 0 ? 'copper' : 'espresso'}
                    aspectClassName="aspect-[4/3] w-full"
                  />
                </Link>
                <div className="mt-4 flex h-5 items-center gap-2 overflow-hidden whitespace-nowrap text-xs text-[#755E4D]">
                  {event.date ? (
                    <span className="shrink-0 tabular-nums">{formatShortDate(event.date)}</span>
                  ) : (
                    <span className="shrink-0">Done</span>
                  )}
                  {event.venueName ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{event.venueName}</span>
                    </>
                  ) : null}
                </div>
                <h3 className="mt-1.5 line-clamp-2 min-h-[3.35rem] font-serif text-xl font-bold leading-[1.32] text-[#3D2112]">
                  <Link
                    to={`/events/${event.slug}`}
                    className="transition-colors hover:text-[#B86128]"
                  >
                    {event.title}
                  </Link>
                </h3>
                <p className="mt-2 line-clamp-2 min-h-[2.8rem] text-sm leading-[1.6] text-[#5C3723]">
                  {event.shortDescription || ''}
                </p>
                <div className="mt-auto border-t border-[#DFD0B8]/70 pt-3.5 text-xs">
                  <Link
                    to={`/events/${event.slug}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[#B86128] transition-colors hover:text-[#3D2112]"
                  >
                    <span>View details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {/* 4. Gallery Preview */}
      {galleryPreview.length > 0 ? (
        <section className="py-14">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold text-[#B86128]">Gallery</p>
              <h2 className="mt-1.5 font-serif text-3xl sm:text-[34px] font-bold leading-[1.18] text-[#3D2112]">
                From the archive
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#5C3723] transition-colors hover:text-[#B86128] whitespace-nowrap shrink-0"
            >
              <span>Complete gallery</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-9 grid grid-cols-1 gap-7 md:grid-cols-3">
            {galleryPreview.map((photo) => (
              <Link
                key={photo.id}
                to="/gallery"
                className="clay-surface clay-card-hover group flex h-full flex-col p-4"
              >
                <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[14px] bg-[#E8DAC2]">
                  <img
                    src={photo.imageUrl}
                    alt={photo.title}
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-3.5 flex flex-1 flex-col px-1">
                  <p className="line-clamp-1 font-serif text-lg font-bold leading-snug text-[#3D2112]">
                    {photo.title}
                  </p>
                  <p className="mt-1 line-clamp-1 min-h-[1.15rem] text-xs text-[#755E4D]">
                    {photo.eventTitle || 'Rogha archive'}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* 5. Closing Espresso Banner */}
      <section className="py-12">
        <div className="clay-surface-espresso px-8 py-14 text-center text-[#FAF4E8] sm:px-14 sm:py-16">
          <DoveMark className="mx-auto h-9 w-11 text-[#E5B88E]" />
          <p className="mt-5 font-pashto text-2xl text-[#E5B88E]" dir="rtl">
            راشئ، کښېنئ، خبرې وکړو
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl font-serif text-2xl sm:text-[34px] font-bold leading-[1.24] text-[#FAF4E8]">
            Come with your curiosity, bring your questions, and challenge your own assumptions.
          </h2>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              to={featuredUpcoming?.registrationOpen ? '/register' : '/events'}
              className="clay-btn-primary inline-flex min-h-[48px] items-center gap-2 px-7 py-3 text-sm font-semibold whitespace-nowrap shrink-0"
            >
              <span>
                {featuredUpcoming && featuredUpcoming.registrationOpen
                  ? 'Register now'
                  : 'Explore gatherings'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={settings.instagramUrl || 'https://instagram.com/rogha_pk'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] border border-[#E5B88E]/35 px-6 py-3 text-sm font-medium text-[#FAF4E8] transition-colors hover:border-[#E5B88E] whitespace-nowrap shrink-0"
            >
              <span>Follow @rogha_pk</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
