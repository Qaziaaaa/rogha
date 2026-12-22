import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {X} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {formatShortDate} from '../lib/api';
import {DoveMark} from '../components/DoveMark';
import {SeoHead} from '../components/SeoHead';
import type {GalleryPhoto} from '../types/rogha';

export function GalleryPage() {
  const {gallery, loadingPublic} = useRogha();
  const [selectedEvent, setSelectedEvent] = useState<string>('all');
  const [activePhoto, setActivePhoto] = useState<GalleryPhoto | null>(null);

  const eventOptions = Array.from(
    new Map(
      gallery
        .filter((p) => p.eventSlug && p.eventTitle)
        .map((p) => [p.eventSlug, p.eventTitle])
    ).entries()
  );

  const visiblePhotos =
    selectedEvent === 'all'
      ? gallery
      : gallery.filter((p) => p.eventSlug === selectedEvent);

  useEffect(() => {
    if (!activePhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActivePhoto(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activePhoto]);

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-14 lg:px-8">
      <SeoHead
        title="Gallery & Archive | Rogha (روغه) Peshawar"
        description="Explore photographs and posters from Rogha's tea debates, heritage walks, and community gatherings across historic Peshawar."
        canonicalPath="/gallery"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'ImageGallery',
          name: 'Rogha Gallery & Archive',
          description:
            'Photographs and posters documenting Rogha intellectual gatherings across Peshawar.',
          url: `${window.location.origin}/gallery`,
        }}
      />
      <header className="max-w-2xl">
        <p className="text-xs font-semibold text-[#B86128]">Gallery</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-[42px] font-bold leading-[1.12] text-[#3D2112]">
          Moments from the gatherings
        </h1>
        <p className="mt-4 text-[16px] leading-[1.72] text-[#5C3723]">
          Photographs and posters documenting Rogha evenings across Peshawar.
        </p>
      </header>

      {eventOptions.length > 0 ? (
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedEvent('all')}
            className={`max-w-full whitespace-normal break-words px-4 py-2 text-left text-xs font-semibold leading-snug ${
              selectedEvent === 'all' ? 'clay-btn-primary' : 'clay-btn-secondary'
            }`}
          >
            All photographs
          </button>
          {eventOptions.map(([slug, title]) => (
            <button
              key={slug}
              type="button"
              onClick={() => setSelectedEvent(slug)}
              className={`max-w-full whitespace-normal break-words px-4 py-2 text-left text-xs font-semibold leading-snug ${
                selectedEvent === slug ? 'clay-btn-primary' : 'clay-btn-secondary'
              }`}
            >
              {title}
            </button>
          ))}
        </div>
      ) : null}

      {loadingPublic ? (
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="clay-surface aspect-[4/3] animate-pulse" />
          ))}
        </div>
      ) : visiblePhotos.length > 0 ? (
        <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {visiblePhotos.map((photo) => (
            <figure
              key={photo.id}
              className="clay-surface clay-card-hover group flex h-full flex-col p-4"
            >
              <button
                type="button"
                onClick={() => setActivePhoto(photo)}
                className="block w-full shrink-0 overflow-hidden rounded-[14px] bg-[#E8DAC2] text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B86128]"
              >
                <img
                  src={photo.imageUrl}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
              </button>
              <figcaption className="mt-4 flex flex-1 flex-col px-1">
                <p className="line-clamp-1 font-serif text-lg font-bold leading-snug text-[#3D2112]">
                  {photo.title}
                </p>
                <p className="mt-1.5 line-clamp-2 min-h-[2.45rem] text-xs leading-[1.6] text-[#5C3723]">
                  {photo.caption || ''}
                </p>
                <div className="mt-auto flex min-h-[2rem] items-center gap-2 overflow-hidden whitespace-nowrap border-t border-[#DFD0B8]/70 pt-3 text-xs text-[#755E4D]">
                  {photo.takenDate ? (
                    <span className="shrink-0 tabular-nums">{formatShortDate(photo.takenDate)}</span>
                  ) : null}
                  {photo.takenDate && photo.eventTitle ? <span aria-hidden="true">·</span> : null}
                  {photo.eventSlug && photo.eventTitle ? (
                    <Link
                      to={`/events/${photo.eventSlug}`}
                      className="truncate font-medium text-[#B86128] hover:underline"
                    >
                      {photo.eventTitle}
                    </Link>
                  ) : photo.eventTitle ? (
                    <span className="truncate">{photo.eventTitle}</span>
                  ) : (
                    <span>Rogha archive</span>
                  )}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="clay-surface mt-12 px-8 py-16 text-center">
          <DoveMark className="mx-auto h-8 w-10 text-[#B86128]" />
          <p className="mt-4 font-serif text-2xl font-bold text-[#3D2112]">
            The gallery is quiet for now
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#755E4D]">
            Organizers can add gathering photographs anytime from the Organizer Portal.
          </p>
        </div>
      )}

      {/* Lightbox */}
      {activePhoto ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#241309]/90 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => setActivePhoto(null)}
        >
          <button
            type="button"
            onClick={() => setActivePhoto(null)}
            className="clay-btn-secondary absolute right-5 top-5 inline-flex h-11 w-11 items-center justify-center"
            aria-label="Close photograph"
          >
            <X className="h-5 w-5" />
          </button>
          <div
            className="clay-surface max-h-[90vh] w-full max-w-3xl overflow-auto p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activePhoto.imageUrl}
              alt={activePhoto.title}
              referrerPolicy="no-referrer"
              className="mx-auto max-h-[68vh] w-auto rounded-[16px] object-contain"
            />
            <div className="mt-4 text-center">
              <p className="font-serif text-xl font-bold text-[#3D2112]">{activePhoto.title}</p>
              {activePhoto.caption ? (
                <p className="mx-auto mt-1.5 max-w-xl text-sm text-[#5C3723]">
                  {activePhoto.caption}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-[#755E4D]">
                {[
                  activePhoto.eventTitle,
                  activePhoto.takenDate ? formatShortDate(activePhoto.takenDate) : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
