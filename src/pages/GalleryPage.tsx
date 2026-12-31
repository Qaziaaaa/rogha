import {useEffect, useMemo} from 'react';
import {useSearchParams} from 'react-router-dom';
import {useRogha} from '../context/RoghaContext';
import {DoveMark} from '../components/DoveMark';
import {AlbumBookCard, AlbumBookReader, type AlbumBookData} from '../components/AlbumBook';
import {GallerySlider} from '../components/GallerySlider';
import {SeoHead} from '../components/SeoHead';
import type {GalleryPhoto} from '../types/rogha';

type Album = AlbumBookData;

export function GalleryPage() {
  const {doneEvents, gallery, loadingPublic} = useRogha();
  const [searchParams, setSearchParams] = useSearchParams();

  const albumKey = searchParams.get('album');
  const startPhotoId = searchParams.get('photo');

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

    const standalone = gallery.filter((p) => !p.eventSlug || !doneSlugs.has(p.eventSlug));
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

  const activeAlbum = useMemo<Album | null>(() => {
    if (!albumKey) return null;
    const found = albums.find((a) => a.key === albumKey);
    if (found) return found;
    if (startPhotoId) {
      const photo = gallery.find((p) => p.id === startPhotoId);
      if (photo) {
        return {
          key: 'rogha-archive',
          title: 'Rogha archive',
          subtitle: 'Club identity, posters & standalone photographs',
          date: '',
          eventSlug: '',
          badge: 'Archive',
          coverImageUrl: photo.imageUrl,
          photos: [photo],
        };
      }
    }
    return null;
  }, [albumKey, albums, gallery, startPhotoId]);

  useEffect(() => {
    if (loadingPublic) return;
    if (albumKey && !activeAlbum) {
      const next = new URLSearchParams(searchParams);
      next.delete('album');
      next.delete('photo');
      setSearchParams(next, {replace: true});
    }
  }, [albumKey, activeAlbum, loadingPublic, searchParams, setSearchParams]);

  const sliderPhotos = useMemo(
    () => [
      ...gallery.filter((p) => p.featured),
      ...gallery.filter((p) => !p.featured),
    ].slice(0, 10),
    [gallery]
  );

  const openAlbum = (key: string, photoId?: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('album', key);
    if (photoId) next.set('photo', photoId);
    else next.delete('photo');
    setSearchParams(next, {replace: false});
  };

  const closeAlbum = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('album');
    next.delete('photo');
    setSearchParams(next, {replace: false});
  };

  const openArchivePhoto = (photo: GalleryPhoto) => {
    const host = albums.find((a) => a.photos.some((p) => p.id === photo.id));
    if (host) openAlbum(host.key, photo.id);
    else openAlbum('rogha-archive', photo.id);
  };

  const albumGridClass =
    albums.length === 1
      ? 'max-w-[280px]'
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
          Browse a rotating selection of archive photographs, or open a keepsake album from each
          past event and turn through its pages.
        </p>
      </header>

      {loadingPublic ? (
        <div className="mt-10 space-y-12">
          <div className="clay-surface h-[320px] animate-pulse sm:h-[440px] lg:h-[500px]" />
          <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="clay-surface aspect-[3/4] animate-pulse" />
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
                  The keepsake shelf
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#755E4D]">
                  Each past event lives in its own album book. Open one to turn through its pages.
                </p>
              </div>
              <span className="text-xs font-semibold tabular-nums text-[#755E4D]">
                {albums.length} {albums.length === 1 ? 'volume' : 'volumes'}
              </span>
            </div>

            {albums.length > 0 ? (
              <div className={`mt-10 grid gap-x-8 gap-y-10 ${albumGridClass}`}>
                {albums.map((album, idx) => (
                  <AlbumBookCard
                    key={album.key}
                    album={album}
                    index={idx}
                    onOpen={() => openAlbum(album.key)}
                  />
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

      {activeAlbum ? (
        <AlbumBookReader
          album={activeAlbum}
          startPhotoId={startPhotoId}
          onClose={closeAlbum}
        />
      ) : null}
    </div>
  );
}
