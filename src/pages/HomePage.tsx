import {Link} from 'react-router-dom';
import {ArrowRight, ArrowUpRight, Calendar, Clock, MapPin, Mic} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {formatEventDate, formatFee, formatShortDate} from '../lib/api';
import {DoveMark, EditorialCover} from '../components/DoveMark';
import {GallerySlider} from '../components/GallerySlider';
import {
  DEFAULT_SITE_DESCRIPTION,
  DEFAULT_SITE_TITLE,
  SeoHead,
} from '../components/SeoHead';

export function HomePage() {
  const {featuredUpcoming, doneEvents, gallery, settings, loadingPublic} = useRogha();

  const selectedDone = doneEvents.slice(0, 3);
  const sliderPhotos = [
    ...gallery.filter((p) => p.featured),
    ...gallery.filter((p) => !p.featured),
  ].slice(0, 8);
  const doneSlugs = new Set(doneEvents.map((ev) => ev.slug));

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
      <section className="hero-stage relative isolate pb-6 pt-3 md:pb-8 md:pt-3 lg:pb-8 lg:pt-3">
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

          <div className="hero-copy relative z-10 mx-auto max-w-4xl pb-24 pt-20 text-center sm:pt-24">
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 sm:gap-x-3.5">
            <span className="hidden h-px w-12 bg-[#D6C3A5] sm:block" aria-hidden="true" />
            <span className="font-pashto text-lg font-semibold tracking-normal text-[#B86128]" dir="rtl">
              روغه
            </span>
            <span className="text-xs text-[#B86128]" aria-hidden="true">·</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-[#755E4D] sm:text-xs">
              Where books, a cup of chai &amp; curious minds meet
            </span>
            <span className="hidden h-px w-12 bg-[#D6C3A5] sm:block" aria-hidden="true" />
          </div>

          <h1 className="mt-7 font-serif text-[clamp(2.45rem,5.4vw,4.35rem)] font-bold leading-[1.1] tracking-[-0.02em] text-[#3D2112]">
            A Community Club of
            <br className="hidden sm:block" />{' '}
            <span className="italic font-normal text-[#B86128]">Intellectuals</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-[16px] leading-[1.78] text-[#5C3723] sm:text-[17px]">
            Discover. Learn. Connect. An independent community club for curious minds, gathering
            around tea debates, heritage walks, and honest conversation.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-9 sm:gap-4">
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

        {/* Featured Next Gathering — large editorial card */}
        <div className="relative z-10 mx-auto mt-2 max-w-5xl">
          {loadingPublic ? (
            <div className="clay-surface h-[340px] animate-pulse" />
          ) : featuredUpcoming ? (
            <article className="clay-surface group overflow-hidden p-0">
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="relative min-h-[230px] overflow-hidden bg-[#E8DAC2] md:col-span-5 md:min-h-[390px]">
                  {featuredUpcoming.coverImageUrl ? (
                    <img
                      src={featuredUpcoming.coverImageUrl}
                      alt={featuredUpcoming.title}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  ) : (
                    <EditorialCover
                      imageUrl=""
                      title={featuredUpcoming.title}
                      subtitle={featuredUpcoming.subtitle}
                      dateLabel={featuredUpcoming.date ? formatShortDate(featuredUpcoming.date) : ''}
                      variant="copper"
                      aspectClassName="h-full min-h-[230px] w-full md:min-h-[390px]"
                      className="rounded-none shadow-none"
                    />
                  )}
                </div>

                <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7 lg:p-10">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="rounded-full border border-[#E5C59A] bg-[#FCF4E8] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#964918]">
                      Next gathering
                    </span>
                    {hasFeaturedDate ? (
                      <span className="text-xs font-medium tabular-nums text-[#755E4D]">
                        {formatShortDate(featuredUpcoming.date)}
                      </span>
                    ) : null}
                  </div>

                  <h2 className="mt-4 font-serif text-2xl font-bold leading-[1.18] text-[#3D2112] sm:text-3xl lg:text-[34px]">
                    <Link
                      to={`/events/${featuredUpcoming.slug}`}
                      className="transition-colors hover:text-[#B86128]"
                    >
                      {featuredUpcoming.title}
                    </Link>
                  </h2>

                  {featuredUpcoming.subtitle ? (
                    <p className="mt-2 font-serif text-base italic text-[#5C3723] sm:text-lg">
                      {featuredUpcoming.subtitle}
                    </p>
                  ) : null}

                  {featuredUpcoming.speaker ? (
                    <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#B86128]">
                      <Mic className="h-4 w-4 shrink-0" />
                      <span>With {featuredUpcoming.speaker}</span>
                    </p>
                  ) : null}

                  {featuredUpcoming.shortDescription ? (
                    <p className="mt-4 line-clamp-3 text-sm leading-[1.75] text-[#5C3723]">
                      {featuredUpcoming.shortDescription}
                    </p>
                  ) : null}

                  <dl className="mt-6 grid grid-cols-1 gap-x-5 gap-y-3.5 text-sm text-[#5C3723] sm:grid-cols-2">
                    <div className="flex items-start gap-2.5">
                      <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#B86128]" />
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#755E4D]">
                          Date
                        </dt>
                        <dd className="mt-0.5 leading-snug">
                          {featuredUpcoming.date
                            ? formatEventDate(featuredUpcoming.date)
                            : 'Date to be announced'}
                        </dd>
                      </div>
                    </div>
                    {featuredUpcoming.time ? (
                      <div className="flex items-start gap-2.5">
                        <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B86128]" />
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#755E4D]">
                            Time
                          </dt>
                          <dd className="mt-0.5 leading-snug">{featuredUpcoming.time}</dd>
                        </div>
                      </div>
                    ) : null}
                    {featuredUpcoming.venueName ? (
                      <div className="flex items-start gap-2.5 sm:col-span-2">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B86128]" />
                        <div>
                          <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#755E4D]">
                            Venue
                          </dt>
                          <dd className="mt-0.5 leading-snug">
                            {featuredUpcoming.venueName}
                            {featuredUpcoming.venueAddress ? (
                              <span className="text-[#755E4D]">
                                {' '}
                                · {featuredUpcoming.venueAddress}
                              </span>
                            ) : null}
                          </dd>
                        </div>
                      </div>
                    ) : null}
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#B86128] text-[10px] font-bold text-[#B86128]">
                        ₨
                      </span>
                      <div>
                        <dt className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#755E4D]">
                          Fee
                        </dt>
                        <dd className="mt-0.5 leading-snug tabular-nums">
                          {formatFee(featuredUpcoming.feeAmount, featuredUpcoming.feeCurrency)}
                        </dd>
                      </div>
                    </div>
                  </dl>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <Link
                      to={
                        featuredUpcoming.registrationOpen
                          ? '/register'
                          : `/events/${featuredUpcoming.slug}`
                      }
                      className="clay-btn-primary inline-flex min-h-[46px] items-center gap-2 px-6 py-2.5 text-sm font-semibold"
                    >
                      <span>
                        {featuredUpcoming.registrationOpen
                          ? 'Register for this gathering'
                          : 'View gathering'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    {featuredUpcoming.registrationOpen ? (
                      <Link
                        to={`/events/${featuredUpcoming.slug}`}
                        className="clay-btn-secondary inline-flex min-h-[46px] items-center px-5 py-2.5 text-sm font-semibold"
                      >
                        Details
                      </Link>
                    ) : null}
                  </div>

                  <p className="mt-3 text-xs text-[#755E4D]">
                    {featuredUpcoming.registrationOpen
                      ? 'Registrations are open — reserve your seat online.'
                      : 'Announcement — full details are available on the event page.'}
                  </p>
                </div>
              </div>
            </article>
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
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-serif text-sm font-bold text-[#B86128] tabular-nums">02</span>
              <span className="rounded-full border border-[#D6C3A5] bg-[#F4EAD9] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#755E4D]">
                Coming soon
              </span>
            </div>
            <h3 className="mt-3 min-h-[3.4rem] font-serif text-xl font-bold leading-snug text-[#3D2112]">
              Heritage Walks
            </h3>
            <p className="mt-2.5 text-sm leading-[1.72] text-[#5C3723]">
              Guided mornings walking historic Peshawar and Androon-e-Shehar with scholars and
              archaeologists uncovering forgotten stories.
            </p>
          </div>

          <div className="clay-surface clay-card-hover flex h-full flex-col p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-serif text-sm font-bold text-[#B86128] tabular-nums">03</span>
              <span className="rounded-full border border-[#D6C3A5] bg-[#F4EAD9] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#755E4D]">
                Coming soon
              </span>
            </div>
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
                    dateLabel={event.date ? formatShortDate(event.date) : 'Past event'}
                    variant={idx % 2 === 0 ? 'copper' : 'espresso'}
                    aspectClassName="aspect-[4/3] w-full"
                  />
                </Link>
                <div className="mt-4 flex h-5 items-center gap-2 overflow-hidden whitespace-nowrap text-xs text-[#755E4D]">
                  {event.date ? (
                    <span className="shrink-0 tabular-nums">{formatShortDate(event.date)}</span>
                  ) : (
                    <span className="shrink-0">Past event</span>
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
      {sliderPhotos.length > 0 ? (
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
              <span>Event albums</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-9">
            <GallerySlider
              photos={sliderPhotos}
              ariaLabel="Rotating Rogha archive photographs"
              getHref={(photo) =>
                `/gallery?album=${encodeURIComponent(
                  photo.eventSlug && doneSlugs.has(photo.eventSlug)
                    ? photo.eventSlug
                    : 'rogha-archive'
                )}&photo=${encodeURIComponent(photo.id)}`
              }
            />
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
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 sm:mt-9 sm:gap-4">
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

      <section className="border-t border-[#D6C3A5] py-14">
        <div className="flex flex-col items-center text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#B86128]">
            Collaborations &amp; partners
          </p>
          <h2 className="mt-2 font-serif text-2xl sm:text-[30px] font-bold leading-[1.2] text-[#3D2112]">
            Our professional collaborators
          </h2>
          <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-[#755E4D]">
            A running record of the people, venues, and organizations that have helped make Rogha
            gatherings possible.
          </p>
        </div>
        {settings.collaborators && settings.collaborators.length > 0 ? (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {settings.collaborators.map((collab, index) => {
              const inner = (
                <div className="clay-surface flex h-full flex-col items-center justify-center gap-2 px-6 py-6 text-center">
                  {collab.logoUrl ? (
                    <div className="flex h-12 w-full items-center justify-center">
                      <img
                        src={collab.logoUrl}
                        alt={collab.name || 'Collaborator logo'}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="max-h-12 w-auto max-w-[180px] object-contain"
                      />
                    </div>
                  ) : null}
                  {collab.name ? (
                    <span className="font-serif text-lg font-bold leading-snug text-[#3D2112]">
                      {collab.name}
                    </span>
                  ) : null}
                  {collab.note ? (
                    <span className="text-xs leading-relaxed text-[#755E4D]">{collab.note}</span>
                  ) : null}
                  {collab.url ? (
                    <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#B86128]">
                      Visit partner <ArrowUpRight className="h-3 w-3" />
                    </span>
                  ) : null}
                </div>
              );
              return collab.url ? (
                <a
                  key={`${collab.name || collab.logoUrl}-${index}`}
                  href={collab.url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={collab.name || 'Collaborator'}
                  className="block h-full transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {inner}
                </a>
              ) : (
                <div key={`${collab.name || collab.logoUrl}-${index}`} className="h-full">
                  {inner}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="clay-surface mx-auto mt-8 max-w-2xl px-8 py-10 text-center">
            <p className="font-serif text-lg font-bold text-[#3D2112]">
              Collaboration record in progress
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#755E4D]">
              As Rogha works with cafes, cultural spaces, speakers, and community partners, each
              collaboration will be recorded here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
