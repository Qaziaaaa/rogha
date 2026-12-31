import {useEffect, useMemo, useState} from 'react';
import {Link, useSearchParams} from 'react-router-dom';
import {ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Images, X} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {formatShortDate} from '../lib/api';
import {DoveMark, EditorialCover} from '../components/DoveMark';
import {GallerySlider} from '../components/GallerySlider';
import {SeoHead} from '../components/SeoHead';
import type {GalleryPhoto} from '../types/rogha';

interface Album {
  key: string;
  title: string;
  subtitle: string;
  date: string;
  eventSlug: string;
  badge: string;
  coverImageUrl: string;
  photos: GalleryPhoto[];
}

export function GalleryPage() {
  const {doneEvents, gallery, loadingPublic} = useRogha();
  const [searchParams, setSearchParams] = useSearchParams();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const albumKey = searchParams.get('album');

  const albums = useMemo<Album[]>(() => {
    const doneSlugs = new Set(doneEvents.map((ev) => ev.slug));
    const eventAlbums: Album[] = doneEvents.map((event) => {
      const photos = gallery.filter((p) => p.eventSlug === event.slug);
      return {
        key: event.slug,
        title: event.title,
        subtitle: event.subtitle,
        date: event.date,
        eventSlug: event.slug,
        badge: 'Past event',
        coverImageUrl: event.coverImageUrl || photos[0]?.imageUrl || '',
        photos,
      };
    });

    const standalone = gallery.filter(
      (p) => !p.eventSlug || !doneSlugs.has(p.eventSlug)
    );
    if (standalone.length > 0) {
      eventAlbums.push({
        key: 'rogha-archive',
        title: 'Rogha archive',
        subtitle: 'Club identity, posters & standalone photographs',
        date: '',
        eventSlug: '',
        badge: 'Archive',
        coverImageUrl: standalone[0].imageUrl,
        photos: standalone,
      });
    }
    return eventAlbums;
  }, [doneEvents, gallery]);

  const activeAlbum = albumKey ? albums.find((a) => a.key === albumKey) ?? null : null;
  const sliderPhotos = useMemo(
    () => [
      ...gallery.filter((p) => p.featured),
      ...gallery.filter((p) => !p.featured),
    ].slice(0, 10),
    [gallery]
  );
  const viewerPhotos = activeAlbum ? activeAlbum.photos : gallery;
  const viewerIndex = activeAlbum ? lightboxIndex ?? 0 : lightboxIndex;
  const viewerPhoto = viewerIndex !== null ? viewerPhotos[viewerIndex] ?? null : null;
  const viewerOpen = Boolean(activeAlbum) || lightboxIndex !== null;

  const setAlbum = (key: string | null) => {
    setLightboxIndex(key ? 0 : null);
    const next = new URLSearchParams(searchParams);
    if (key) next.set('album', key);
    else next.delete('album');
    setSearchParams(next, {replace: false});
  };

  const closeViewer = () => {
    if (activeAlbum) setAlbum(null);
    else setLightboxIndex(null);
  };

  const openArchivePhoto = (photo: GalleryPhoto) => {
    const idx = gallery.findIndex((p) => p.id === photo.id);
    if (idx >= 0) setLightboxIndex(idx);
  };

  const stepViewer = (step: number) => {
    if (viewerPhotos.length === 0) return;
    setLightboxIndex(((viewerIndex ?? 0) + step + viewerPhotos.length) % viewerPhotos.length);
  };

  useEffect(() => {
    if (!albumKey) {
      setLightboxIndex(null);
      return;
    }
    if (!activeAlbum) {
      const next = new URLSearchParams(searchParams);
      next.delete('album');
      setSearchParams(next, {replace: true});
      return;
    }
    setLightboxIndex(0);
  }, [albumKey, activeAlbum?.key]);

  useEffect(() => {
    if (!viewerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
      if (e.key === 'ArrowLeft') stepViewer(-1);
      if (e.key === 'ArrowRight') stepViewer(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [viewerOpen, viewerIndex, viewerPhotos.length, activeAlbum?.key]);

  const albumGridClass =
    albums.length === 1
      ? 'max-w-sm'
      : albums.length === 2
        ? 'grid-cols-1 sm:grid-cols-2'
        : albums.length === 3
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-14 lg:px-8">
      <SeoHead
        title="Gallery & Event Albums | Rogha (روغه) Peshawar"
        description="Explore Rogha's automatic gallery slideshow and complete photo albums from past tea debates and community gatherings."
        canonicalPath="/gallery"
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'ImageGallery',
          name: 'Rogha Gallery & Event Albums',
          description:
            'Photographs and posters documenting Rogha intellectual gatherings across Peshawar.',
          url: `${window.location.origin}/gallery`,
        }}
      />
      <header className="max-w-2xl">
        <p className="text-xs font-semibold text-[#B86128]">Gallery &amp; archive</p>
        <h1 className="mt-2 font-serif text-4xl sm:text-[42px] font-bold leading-[1.12] text-[#3D2112]">
          Moments from the gatherings
        </h1>
        <p className="mt-4 text-[16px] leading-[1.72] text-[#5C3723]">
          Browse a rotating selection of archive photographs, or open a complete album from each
          past event.
        </p>
      </header>

      {loadingPublic ? (
        <div className="mt-10 space-y-12">
          <div className="clay-surface h-[280px] animate-pulse sm:h-[400px] lg:h-[460px]" />
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="clay-surface aspect-[4/3] animate-pulse" />
            ))}
          </div>
        </div>
      ) : (
        <>
          {sliderPhotos.length > 0 ? (
            <section className="mt-10">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[#B86128]">
                  Automatic archive slider
                </p>
                <p className="text-xs text-[#755E4D]">
                  Previous photographs from Rogha gatherings
                </p>
              </div>
              <GallerySlider
                photos={sliderPhotos}
                ariaLabel="Previous Rogha gallery photographs"
                onPhotoClick={openArchivePhoto}
              />
            </section>
          ) : null}

          <section className="mt-14">
            <div className="flex flex-col items-start justify-between gap-3 border-b border-[#D6C3A5] pb-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-[#B86128]">Event albums</p>
                <h2 className="mt-1.5 font-serif text-3xl font-bold leading-[1.18] text-[#3D2112] sm:text-[34px]">
                  Browse by past event
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#755E4D]">
                  Open any album to see its photographs directly in a full-screen slideshow.
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#755E4D]">
                {albums.length} {albums.length === 1 ? 'album' : 'albums'}
              </span>
            </div>

            {albums.length > 0 ? (
              <div className={`mt-9 grid gap-7 ${albumGridClass}`}>
                {albums.map((album) => (
                  <button
                    key={album.key}
                    type="button"
                    onClick={() => setAlbum(album.key)}
                    className="clay-surface clay-card-hover group flex h-full flex-col p-5 text-left"
                  >
                    <div className="relative overflow-hidden rounded-[14px]">
                      <EditorialCover
                        imageUrl={album.coverImageUrl}
                        title={album.title}
                        subtitle={album.subtitle}
                        dateLabel={album.date ? formatShortDate(album.date) : album.badge}
                        variant="espresso"
                        aspectClassName="aspect-[4/3] w-full"
                      />
                      <span className="absolute left-3 top-3 rounded-full border border-[#E5C59A] bg-[#FAF5EC]/95 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#964918]">
                        {album.photos.length > 0 ? album.badge : 'Photos coming soon'}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-1 flex-col px-1">
                      <p className="text-xs font-semibold tabular-nums text-[#755E4D]">
                        {album.photos.length}{' '}
                        {album.photos.length === 1 ? 'photograph' : 'photographs'}
                      </p>
                      <h3 className="mt-1.5 line-clamp-2 min-h-[3.35rem] font-serif text-xl font-bold leading-[1.32] text-[#3D2112]">
                        {album.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 min-h-[2.6rem] text-sm leading-[1.6] text-[#5C3723]">
                        {album.subtitle || 'Photographs from this gathering'}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1.5 border-t border-[#DFD0B8]/70 pt-3.5 text-xs font-semibold text-[#B86128] transition-colors group-hover:text-[#3D2112]">
                        <span>Open album</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="clay-surface mt-9 px-8 py-16 text-center">
                <DoveMark className="mx-auto h-8 w-10 text-[#B86128]" />
                <p className="mt-4 font-serif text-2xl font-bold text-[#3D2112]">
                  The gallery is quiet for now
                </p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#755E4D]">
                  Past event albums and archive photographs will appear here as organizers add them.
                </p>
              </div>
            )}
          </section>
        </>
      )}

      {viewerOpen ? (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[#241309]/95 p-4 text-[#F8F1E4] sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={activeAlbum ? activeAlbum.title : viewerPhoto?.title || 'Gallery photograph'}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/15 pb-3">
            <button
              type="button"
              onClick={closeViewer}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/25 px-4 text-xs font-semibold text-[#F8F1E4] transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>All albums</span>
            </button>
            <div className="min-w-0 text-center">
              <p className="truncate font-serif text-base font-bold sm:text-lg">
                {activeAlbum ? activeAlbum.title : 'Rogha archive'}
              </p>
              {viewerPhotos.length > 0 ? (
                <p className="text-[11px] tabular-nums text-[#E3CFAF]">
                  {(viewerIndex ?? 0) + 1} / {viewerPhotos.length} ·{' '}
                  {activeAlbum ? activeAlbum.badge : 'Archive'}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={closeViewer}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 text-[#F8F1E4] transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E]"
              aria-label="Close album"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {activeAlbum && viewerPhotos.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center text-center">
              <Images className="h-9 w-9 text-[#E5B88E]" />
              <p className="mt-4 font-serif text-2xl font-bold text-[#F8F1E4]">
                This album is being prepared
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-[#E3CFAF]">
                Photographs from this past event will appear here as soon as organizers add them.
              </p>
              <Link
                to={`/events/${activeAlbum.eventSlug}`}
                className="mt-6 inline-flex min-h-[42px] items-center gap-2 rounded-full border border-[#E5B88E]/45 px-5 text-xs font-semibold text-[#E5B88E] hover:border-[#E5B88E]"
              >
                <span>Event details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : viewerPhoto ? (
            <>
              <div className="relative flex min-h-0 flex-1 items-center justify-center py-4">
                {viewerPhotos.length > 1 ? (
                  <>
                    <button
                      type="button"
                      onClick={() => stepViewer(-1)}
                      className="absolute left-0 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#241309]/70 text-[#F8F1E4] transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E] sm:left-3"
                      aria-label="Previous photograph"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => stepViewer(1)}
                      className="absolute right-0 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#241309]/70 text-[#F8F1E4] transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E] sm:right-3"
                      aria-label="Next photograph"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </>
                ) : null}
                <img
                  src={viewerPhoto.imageUrl}
                  alt={viewerPhoto.title}
                  referrerPolicy="no-referrer"
                  className="max-h-full max-w-full rounded-[14px] object-contain shadow-[0_20px_60px_-20px_rgba(0,0,0,0.7)]"
                />
              </div>

              <div className="shrink-0 border-t border-white/15 pt-3 text-center">
                <p className="font-serif text-lg font-bold text-[#FFF8EE] sm:text-xl">
                  {viewerPhoto.title}
                </p>
                {viewerPhoto.caption ? (
                  <p className="mx-auto mt-1 max-w-2xl line-clamp-2 text-xs text-[#E3CFAF] sm:text-sm">
                    {viewerPhoto.caption}
                  </p>
                ) : null}
                <p className="mt-1 text-[11px] text-[#C9AF91]">
                  {[
                    viewerPhoto.eventTitle || 'Rogha archive',
                    viewerPhoto.takenDate ? formatShortDate(viewerPhoto.takenDate) : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>

              {viewerPhotos.length > 1 ? (
                <div className="mt-3 flex shrink-0 gap-2 overflow-x-auto pb-1">
                  {viewerPhotos.map((photo, idx) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`View photograph ${idx + 1}: ${photo.title}`}
                      aria-current={idx === viewerIndex ? 'true' : undefined}
                      className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity sm:h-16 sm:w-24 ${
                        idx === viewerIndex
                          ? 'border-[#E5B88E] opacity-100'
                          : 'border-transparent opacity-55 hover:opacity-90'
                      }`}
                    >
                      <img
                        src={photo.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
