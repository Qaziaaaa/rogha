import {useEffect, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {formatShortDate} from '../lib/api';
import type {GalleryPhoto} from '../types/rogha';

interface GallerySliderProps {
  photos: GalleryPhoto[];
  autoPlayMs?: number;
  ariaLabel?: string;
  getHref?: (photo: GalleryPhoto) => string;
  onPhotoClick?: (photo: GalleryPhoto) => void;
}

export function GallerySlider({
  photos,
  autoPlayMs = 4200,
  ariaLabel = 'Gallery slideshow',
  getHref,
  onPhotoClick,
}: GallerySliderProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = photos.length;

  useEffect(() => {
    setIndex((prev) => Math.min(prev, Math.max(0, count - 1)));
  }, [count]);

  useEffect(() => {
    if (count <= 1 || paused || autoPlayMs <= 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [count, paused, autoPlayMs]);

  if (count === 0) return null;

  const go = (step: number) => {
    setIndex((prev) => (prev + step + count) % count);
  };

  const slideContent = (photo: GalleryPhoto, slideIndex: number) => (
    <div className="flex h-full w-full flex-col bg-[#FAF5EC]">
      <div className="min-h-0 flex-1 p-3 sm:p-4">
        <div className="h-full w-full overflow-hidden border border-[#DFD0B8] bg-[#EFE4D0]">
          <img
            src={photo.imageUrl}
            alt={photo.title}
            referrerPolicy="no-referrer"
            loading={slideIndex === index ? 'eager' : 'lazy'}
            className="h-full w-full object-cover"
          />
        </div>
      </div>
      <div className="shrink-0 border-t border-[#DFD0B8] bg-[#FAF5EC] px-5 py-3 text-left sm:px-7 sm:py-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B86128] sm:text-[11px]">
          Rogha archive
        </p>
        <p className="mt-1 line-clamp-1 font-serif text-lg font-bold leading-snug text-[#3D2112] sm:text-xl">
          {photo.title}
        </p>
        <p className="mt-0.5 line-clamp-1 text-[11px] text-[#755E4D] sm:text-xs">
          {[
            photo.eventTitle || 'Community archive',
            photo.takenDate ? formatShortDate(photo.takenDate) : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>
    </div>
  );

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      className="clay-surface overflow-hidden p-0"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) > 40) go(delta < 0 ? 1 : -1);
      }}
    >
      <div className="relative h-[320px] w-full overflow-hidden bg-[#E8DAC2] sm:h-[440px] lg:h-[500px]">
        <div
          className="flex h-full transition-transform duration-700 ease-out motion-reduce:transition-none"
          style={{transform: `translateX(-${index * 100}%)`}}
        >
          {photos.map((photo, slideIndex) => {
            const className =
              'relative block h-full w-full shrink-0 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#E5B88E]';
            const activeProps = {
              'aria-hidden': slideIndex !== index,
              tabIndex: slideIndex === index ? 0 : -1,
            };
            return getHref ? (
              <Link
                key={photo.id}
                to={getHref(photo)}
                className={className}
                {...activeProps}
              >
                {slideContent(photo, slideIndex)}
              </Link>
            ) : (
              <button
                key={photo.id}
                type="button"
                onClick={() => onPhotoClick?.(photo)}
                className={`${className} text-left`}
                {...activeProps}
              >
                {slideContent(photo, slideIndex)}
              </button>
            );
          })}
        </div>

        {count > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous gallery image"
              className="clay-btn-secondary absolute left-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full sm:left-5 sm:h-11 sm:w-11"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next gallery image"
              className="clay-btn-secondary absolute right-3 top-1/2 z-10 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full sm:right-5 sm:h-11 sm:w-11"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="flex items-center justify-between gap-3 border-t border-[#DFD0B8] bg-[#FAF5EC] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-1.5">
            {photos.map((photo, dotIndex) => (
              <button
                key={`dot-${photo.id}`}
                type="button"
                onClick={() => setIndex(dotIndex)}
                aria-label={`Go to image ${dotIndex + 1} of ${count}`}
                aria-current={dotIndex === index ? 'true' : undefined}
                className={`h-2 rounded-full transition-all ${
                  dotIndex === index
                    ? 'w-7 bg-[#B86128]'
                    : 'w-2 bg-[#D6C3A5] hover:bg-[#B86128]/60'
                }`}
              />
            ))}
          </div>
          <span className="text-xs font-semibold tabular-nums text-[#755E4D]">
            {String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
          </span>
        </div>
      ) : null}
    </div>
  );
}
