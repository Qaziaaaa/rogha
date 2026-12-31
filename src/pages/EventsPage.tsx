import {Link} from 'react-router-dom';
import {ArrowRight} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {formatFee, formatShortDate} from '../lib/api';
import {EditorialCover, SectionDivider} from '../components/DoveMark';
import {SeoHead} from '../components/SeoHead';
import type {RoghaEvent} from '../types/rogha';

function EventCard({event, index}: {event: RoghaEvent; index: number}) {
  const isUpcoming = event.status === 'upcoming';
  const statusLabel = isUpcoming
    ? event.registrationOpen
      ? 'Registration open'
      : 'Upcoming'
    : 'Past event';

  return (
    <article className="clay-surface clay-card-hover group flex h-full flex-col p-5 sm:p-6">
      <Link to={`/events/${event.slug}`} className="block shrink-0">
        <EditorialCover
          imageUrl={event.coverImageUrl}
          title={event.title}
          subtitle={event.subtitle}
          dateLabel={event.date ? formatShortDate(event.date) : isUpcoming ? 'Date TBA' : 'Past event'}
          variant={isUpcoming ? 'copper' : index % 2 === 0 ? 'espresso' : 'cream'}
          aspectClassName="aspect-[16/10] w-full"
        />
      </Link>

      <div className="mt-5 flex h-5 items-center gap-x-2 overflow-hidden whitespace-nowrap text-xs text-[#755E4D]">
        <span className={isUpcoming && event.registrationOpen ? 'font-semibold text-[#B86128]' : ''}>
          {statusLabel}
        </span>
        {event.date ? (
          <>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatShortDate(event.date)}</span>
          </>
        ) : isUpcoming ? (
          <>
            <span aria-hidden="true">·</span>
            <span>Date TBA</span>
          </>
        ) : null}
        {isUpcoming ? (
          <>
            <span aria-hidden="true">·</span>
            <span className="truncate tabular-nums">
              {formatFee(event.feeAmount, event.feeCurrency)}
            </span>
          </>
        ) : null}
      </div>

      <h3 className="mt-2 line-clamp-2 min-h-[3.6rem] font-serif text-[22px] font-bold leading-[1.28] text-[#3D2112]">
        <Link to={`/events/${event.slug}`} className="transition-colors hover:text-[#B86128]">
          {event.title}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-3 min-h-[4.8rem] text-[15px] leading-[1.6] text-[#5C3723]">
        {event.shortDescription || ''}
      </p>

      <div className="mt-auto flex items-center justify-between gap-4 border-t border-[#DFD0B8] pt-4 text-sm">
        <span className="truncate text-[#755E4D]">
          {event.venueName || (isUpcoming ? 'Venue TBA' : 'Peshawar')}
        </span>
        <Link
          to={`/events/${event.slug}`}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-semibold text-[#B86128] transition-colors hover:text-[#3D2112]"
        >
          <span>{isUpcoming && event.registrationOpen ? 'Details & register' : 'View details'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}

export function EventsPage() {
  const {upcomingEvents, doneEvents, loadingPublic, publicError} = useRogha();

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-14 lg:px-8">
      <SeoHead
        title="Gatherings & Events | Rogha (روغه) Peshawar"
        description="Browse upcoming tea debates, heritage walks, and past intellectual gatherings hosted by Rogha in Peshawar. View details and reserve your seat."
        canonicalPath="/events"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Rogha Gatherings & Events',
          description:
            'Upcoming and past debates, heritage walks, and intimate community dialogues hosted by Rogha in Peshawar.',
          url: `${window.location.origin}/events`,
          mainEntity: {
            '@type': 'ItemList',
            itemListElement: upcomingEvents.slice(0, 10).map((ev, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${window.location.origin}/events/${ev.slug}`,
              name: ev.title,
            })),
          },
        }}
      />
      <header className="max-w-2xl">
        <p className="text-xs font-semibold text-[#B86128]">Gatherings</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-[42px] font-bold leading-[1.12] text-[#3D2112]">
          Conversations, debates &amp; heritage walks
        </h1>
        <p className="mt-4 text-[16px] leading-[1.72] text-[#5C3723]">
          Browse upcoming announcements or look back at gatherings we have completed.
        </p>
      </header>

      {publicError ? (
        <div className="clay-surface mt-10 p-6 text-sm text-[#963322]">{publicError}</div>
      ) : null}

      {loadingPublic ? (
        <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="clay-surface h-[360px] animate-pulse p-6" />
          ))}
        </div>
      ) : (
        <>
          <section className="mt-12">
            <div className="mb-8 flex items-baseline justify-between border-b border-[#D6C3A5] pb-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D2112]">
                Upcoming
              </h2>
              <span className="text-xs text-[#755E4D] tabular-nums">
                {upcomingEvents.length} {upcomingEvents.length === 1 ? 'event' : 'events'}
              </span>
            </div>

            {upcomingEvents.length > 0 ? (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                {upcomingEvents.map((ev, i) => (
                  <EventCard key={ev.slug} event={ev} index={i} />
                ))}
              </div>
            ) : (
              <div className="clay-surface px-8 py-14 text-center">
                <p className="font-serif text-2xl font-bold text-[#3D2112]">
                  No upcoming gathering posted yet
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#755E4D]">
                  New announcements appear here as soon as the organizers post them.
                </p>
              </div>
            )}
          </section>

          <SectionDivider className="my-16" />

          <section>
            <div className="mb-8 flex items-baseline justify-between border-b border-[#D6C3A5] pb-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#3D2112]">
                Past events
              </h2>
              <span className="text-xs text-[#755E4D] tabular-nums">
                {doneEvents.length} {doneEvents.length === 1 ? 'event' : 'events'}
              </span>
            </div>

            {doneEvents.length > 0 ? (
              <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
                {doneEvents.map((ev, i) => (
                  <EventCard key={ev.slug} event={ev} index={i} />
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#755E4D]">
                Completed gatherings remain listed here for reference.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
