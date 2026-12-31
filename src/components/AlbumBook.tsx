import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Link} from 'react-router-dom';
import {ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Images, X} from 'lucide-react';
import {DoveMark} from './DoveMark';
import {formatShortDate} from '../lib/api';
import type {GalleryPhoto} from '../types/rogha';

export interface AlbumBookData {
  key: string;
  title: string;
  subtitle: string;
  date: string;
  eventSlug: string;
  badge: string;
  coverImageUrl: string;
  photos: GalleryPhoto[];
}

type AlbumPage =
  | {kind: 'title'}
  | {kind: 'photo'; photo: GalleryPhoto; plate: number}
  | {kind: 'empty'}
  | {kind: 'end'};

type OpeningPhase = 'closed' | 'opening' | 'open';

interface AlbumBookCardProps {
  album: AlbumBookData;
  index: number;
  onOpen: () => void;
}

interface TurnState {
  direction: 'next' | 'prev';
  phase: 'start' | 'running';
  front: AlbumPage;
  back: AlbumPage;
  frontSide: 'left' | 'right' | 'single';
  backSide: 'left' | 'right' | 'single';
  underlying: [AlbumPage, AlbumPage | null];
  frontNumber: number;
  backNumber: number;
  underlyingNumbers: [number, number];
}

const COVER_TONES = [
  {spine: '#3D2112', accent: '#B86128', label: 'Vol. I'},
  {spine: '#5C3723', accent: '#CF7638', label: 'Vol. II'},
  {spine: '#2C170B', accent: '#D6A05B', label: 'Vol. III'},
  {spine: '#4A2E1B', accent: '#9C4D1B', label: 'Vol. IV'},
];

export function AlbumBookCard({album, index, onOpen}: AlbumBookCardProps) {
  const tone = COVER_TONES[index % COVER_TONES.length];
  const label = album.photos.length > 0 ? album.badge : 'Photos coming soon';

  return (
    <div className="album-book-slot">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open album: ${album.title}`}
        className="album-book group"
        style={{['--book-spine' as string]: tone.spine, ['--book-accent' as string]: tone.accent}}
      >
        <span className="album-book__spine" aria-hidden="true">
          <span className="album-book__spine-text">{album.title}</span>
        </span>
        <span className="album-book__cover" aria-hidden="true">
          <span className="album-book__photo-window">
            {album.coverImageUrl ? (
              <img
                src={album.coverImageUrl}
                alt=""
                referrerPolicy="no-referrer"
                loading="lazy"
                className="album-book__photo"
              />
            ) : (
              <span className="album-book__draft">
                <DoveMark className="h-9 w-11 text-[#B86128]/75" />
                <span className="mt-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8C735B]">
                  Album in preparation
                </span>
              </span>
            )}
          </span>
          <span className="album-book__label-plate">
            <span className="flex items-center justify-between gap-2">
              <span className="album-book__label">{label}</span>
              <span className="album-book__vol">{tone.label}</span>
            </span>
            <span className="album-book__body">
              <span className="album-book__title">{album.title}</span>
              {album.date ? (
                <span className="album-book__date">{formatShortDate(album.date)}</span>
              ) : null}
            </span>
            <span className="album-book__foot">
              <span>{album.photos.length} plates</span>
              <span className="inline-flex items-center gap-1">
                Open <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </span>
          </span>
          <span className="album-book__ribbon" />
        </span>
        <span className="album-book__pages" aria-hidden="true" />
      </button>
      <div className="album-book__shelf" aria-hidden="true" />
      <div className="mt-3 px-1 text-center">
        <p className="line-clamp-1 font-serif text-sm font-bold text-[#3D2112]">{album.title}</p>
        <p className="mt-0.5 text-[11px] text-[#755E4D]">
          {album.photos.length} {album.photos.length === 1 ? 'photograph' : 'photographs'}
          {album.date ? ` · ${formatShortDate(album.date)}` : ''}
        </p>
      </div>
    </div>
  );
}

interface AlbumBookReaderProps {
  album: AlbumBookData;
  startPhotoId?: string | null;
  onClose: () => void;
}

function useIsWide() {
  const [wide, setWide] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia('(min-width: 768px)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const onChange = () => setWide(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return wide;
}

function BookLeaf({
  turn,
  album,
}: {
  turn: TurnState;
  album: AlbumBookData;
}) {
  const sideClass =
    turn.frontSide === 'single'
      ? `book-leaf--single-${turn.direction}`
      : `book-leaf--${turn.frontSide}`;

  return (
    <div
      className={`book-leaf book-leaf--${turn.direction} ${sideClass} book-leaf--${turn.phase}`}
      aria-hidden="true"
    >
      <div className={`book-leaf__face book-leaf__face--${turn.frontSide}`}>
        <BookPage
          page={turn.front}
          album={album}
          side={turn.frontSide === 'left' ? 'left' : 'right'}
          pageNumber={turn.frontNumber}
          decorative
        />
        <span className="book-leaf__sheen" />
      </div>
      <div className={`book-leaf__face book-leaf__face--back book-leaf__face--${turn.backSide}`}>
        <BookPage
          page={turn.back}
          album={album}
          side={turn.backSide === 'left' ? 'left' : 'right'}
          pageNumber={turn.backNumber}
          decorative
        />
      </div>
    </div>
  );
}

function OpeningCover({
  album,
  phase,
  isWide,
  firstPage,
}: {
  album: AlbumBookData;
  phase: OpeningPhase;
  isWide: boolean;
  firstPage: AlbumPage;
}) {
  return (
    <div
      className={`book-opening-cover ${
        isWide ? 'book-opening-cover--wide' : 'book-opening-cover--single'
      } book-opening-cover--${phase}`}
      aria-hidden="true"
    >
      <div className="book-opening-cover__face book-opening-cover__face--front">
        <span className="book-opening-cover__spine">
          <span className="album-book__spine-text">{album.title}</span>
        </span>
        <div className="book-opening-cover__inner">
          <div className="book-opening-cover__photo">
            {album.coverImageUrl ? (
              <img
                src={album.coverImageUrl}
                alt=""
                referrerPolicy="no-referrer"
                className="album-book__photo"
              />
            ) : (
              <span className="album-book__draft">
                <DoveMark className="h-9 w-11 text-[#B86128]/75" />
                <span className="mt-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8C735B]">
                  Album in preparation
                </span>
              </span>
            )}
          </div>
          <div className="book-opening-cover__plate">
            <span className="album-book__label">{album.badge}</span>
            <p className="book-opening-cover__title">{album.title}</p>
            {album.date ? (
              <p className="album-book__date">{formatShortDate(album.date)}</p>
            ) : null}
            <p className="book-opening-cover__hint">Opening album…</p>
          </div>
          <span className="album-book__ribbon" />
        </div>
      </div>
      {isWide ? (
        <div className="book-opening-cover__face book-opening-cover__face--back">
          <BookPage page={firstPage} album={album} side="left" pageNumber={1} decorative />
        </div>
      ) : null}
      <span className="book-opening-cover__glow" />
    </div>
  );
}

function BookPage({
  page,
  album,
  side,
  pageNumber,
  decorative = false,
}: {
  page: AlbumPage;
  album: AlbumBookData;
  side: 'left' | 'right';
  pageNumber: number;
  decorative?: boolean;
}) {
  if (page.kind === 'title') {
    return (
      <div className={`book-page book-page--${side} book-page--title`} aria-hidden={decorative}>
        <div className="book-page__frame flex h-full flex-col items-center justify-center text-center">
          <DoveMark className="h-8 w-10 text-[#B86128]" />
          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#B86128]">
            Rogha · Keepsake Album
          </p>
          <h3 className="mt-4 max-w-sm font-serif text-2xl font-bold leading-[1.25] text-[#3D2112] sm:text-[28px]">
            {album.title}
          </h3>
          {album.subtitle ? (
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#755E4D] sm:text-sm">
              {album.subtitle}
            </p>
          ) : null}
          <div className="mt-5 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#B86128]">
            <span className="h-px w-7 bg-[#D6C3A5]" />
            <span>{album.photos.length} plates</span>
            <span className="h-px w-7 bg-[#D6C3A5]" />
          </div>
          {album.date ? (
            <p className="mt-3 text-xs text-[#755E4D]">{formatShortDate(album.date)}</p>
          ) : null}
          <p className="mt-6 text-[10px] italic text-[#96816D]">Turn the page to begin</p>
        </div>
        {pageNumber ? (
          <span className={`book-page__folio book-page__folio--${side}`}>
            {String(pageNumber).padStart(2, '0')}
          </span>
        ) : null}
      </div>
    );
  }

  if (page.kind === 'empty') {
    return (
      <div className={`book-page book-page--${side} book-page--title`} aria-hidden={decorative}>
        <div className="book-page__frame flex h-full flex-col items-center justify-center text-center">
          <Images className="h-8 w-8 text-[#B86128]" />
          <p className="mt-4 font-serif text-xl font-bold text-[#3D2112] sm:text-2xl">
            This album is being prepared
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#755E4D] sm:text-sm">
            Photographs from this past event will appear here as soon as organizers add them.
          </p>
          {album.eventSlug && !decorative ? (
            <Link
              to={`/events/${album.eventSlug}`}
              className="mt-6 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D6C3A5] px-5 text-xs font-semibold text-[#B86128] hover:border-[#B86128]"
            >
              <span>Event details</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
        </div>
        {pageNumber ? (
          <span className={`book-page__folio book-page__folio--${side}`}>
            {String(pageNumber).padStart(2, '0')}
          </span>
        ) : null}
      </div>
    );
  }

  if (page.kind === 'end') {
    return (
      <div className={`book-page book-page--${side} book-page--title`} aria-hidden={decorative}>
        <div className="book-page__frame flex h-full flex-col items-center justify-center text-center">
          <DoveMark className="h-8 w-10 text-[#B86128]" />
          <p className="mt-4 font-serif text-xl font-bold text-[#3D2112] sm:text-2xl">
            End of this album
          </p>
          <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#755E4D] sm:text-sm">
            Thank you for browsing this chapter of Rogha’s story.
          </p>
          {album.eventSlug && !decorative ? (
            <Link
              to={`/events/${album.eventSlug}`}
              className="mt-6 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D6C3A5] px-5 text-xs font-semibold text-[#B86128] hover:border-[#B86128]"
            >
              <span>Event details</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : null}
          <p className="mt-5 text-[10px] uppercase tracking-[0.18em] text-[#96816D]">
            Discover · Learn · Connect
          </p>
        </div>
        {pageNumber ? (
          <span className={`book-page__folio book-page__folio--${side}`}>
            {String(pageNumber).padStart(2, '0')}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`book-page book-page--${side} book-page--plate`} aria-hidden={decorative}>
      <div className="book-page__plate-top">
        <span>Plate {String(page.plate).padStart(2, '0')}</span>
        <span>{album.title}</span>
      </div>
      <div className="book-page__mount">
        <img
          src={page.photo.imageUrl}
          alt={page.photo.title}
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="book-page__caption">
        <p className="font-serif text-sm font-bold leading-snug text-[#3D2112] sm:text-[15px]">
          {page.photo.title}
        </p>
        {page.photo.caption ? (
          <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-[#755E4D]">
            {page.photo.caption}
          </p>
        ) : null}
      </div>
      {pageNumber ? (
        <span className={`book-page__folio book-page__folio--${side}`}>
          {String(pageNumber).padStart(2, '0')}
        </span>
      ) : null}
    </div>
  );
}

export function AlbumBookReader({album, startPhotoId, onClose}: AlbumBookReaderProps) {
  const isWide = useIsWide();
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState<TurnState | null>(null);
  const [opening, setOpening] = useState<OpeningPhase>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'open'
      : 'closed'
  );
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const openingTimers = useRef<number[]>([]);
  const touchStartX = useRef<number | null>(null);

  const clearTurnTimers = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    timerRef.current = null;
    rafRef.current = null;
  };

  const pages = useMemo<AlbumPage[]>(() => {
    const list: AlbumPage[] = [{kind: 'title'}];
    if (album.photos.length === 0) {
      list.push({kind: 'empty'});
      return list;
    }
    album.photos.forEach((photo, i) => list.push({kind: 'photo', photo, plate: i + 1}));
    list.push({kind: 'end'});
    return list;
  }, [album.photos]);

  const spreads = useMemo<AlbumPage[][]>(() => {
    if (!isWide) return pages.map((p) => [p]);
    const out: AlbumPage[][] = [];
    for (let i = 0; i < pages.length; i += 2) {
      out.push([pages[i], pages[i + 1] ?? {kind: 'end'}]);
    }
    return out;
  }, [pages, isWide]);

  useEffect(() => {
    clearTurnTimers();
    setTurn(null);
    if (!startPhotoId) {
      setIndex(!isWide && album.photos.length === 0 ? 1 : 0);
      return;
    }
    const photoIdx = album.photos.findIndex((p) => p.id === startPhotoId);
    if (photoIdx < 0) {
      setIndex(0);
      return;
    }
    const pageIdx = photoIdx + 1;
    setIndex(isWide ? Math.floor(pageIdx / 2) : pageIdx);
  }, [album.key, startPhotoId, isWide, album.photos]);

  useEffect(() => {
    openingTimers.current.forEach((id) => window.clearTimeout(id));
    openingTimers.current = [];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setOpening('open');
      return;
    }
    setOpening('closed');
    openingTimers.current = [
      window.setTimeout(() => setOpening('opening'), 180),
      window.setTimeout(() => setOpening('open'), 1220),
    ];
    return () => {
      openingTimers.current.forEach((id) => window.clearTimeout(id));
      openingTimers.current = [];
    };
  }, [album.key]);

  useEffect(() => clearTurnTimers, []);

  const current = spreads[index] ?? spreads[0];
  const canPrev = index > 0;
  const canNext = index < spreads.length - 1;

  const go = useCallback(
    (direction: 'next' | 'prev') => {
      if (turn || opening !== 'open') return;
      const target = index + (direction === 'next' ? 1 : -1);
      if (target < 0 || target >= spreads.length) return;

      const outgoing = spreads[index];
      const incoming = spreads[target];
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reduced) {
        setIndex(target);
        return;
      }

      const pageNo = (spreadIdx: number, side: 'left' | 'right') =>
        isWide ? spreadIdx * 2 + (side === 'left' ? 1 : 2) : spreadIdx + 1;

      let nextTurn: TurnState;
      if (isWide) {
        if (direction === 'next') {
          nextTurn = {
            direction,
            phase: 'start',
            front: outgoing[1],
            frontSide: 'right',
            frontNumber: pageNo(index, 'right'),
            back: incoming[0],
            backSide: 'left',
            backNumber: pageNo(target, 'left'),
            underlying: [outgoing[0], incoming[1]],
            underlyingNumbers: [pageNo(index, 'left'), pageNo(target, 'right')],
          };
        } else {
          nextTurn = {
            direction,
            phase: 'start',
            front: outgoing[0],
            frontSide: 'left',
            frontNumber: pageNo(index, 'left'),
            back: incoming[1],
            backSide: 'right',
            backNumber: pageNo(target, 'right'),
            underlying: [incoming[0], outgoing[1]],
            underlyingNumbers: [pageNo(target, 'left'), pageNo(index, 'right')],
          };
        }
      } else {
        nextTurn = {
          direction,
          phase: 'start',
          front: outgoing[0],
          frontSide: 'single',
          frontNumber: pageNo(index, 'left'),
          back: incoming[0],
          backSide: 'single',
          backNumber: pageNo(target, 'left'),
          underlying: [incoming[0], null],
          underlyingNumbers: [pageNo(target, 'left'), 0],
        };
      }

      setTurn(nextTurn);
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setTurn((prev) => (prev ? {...prev, phase: 'running'} : null));
        });
      });
      timerRef.current = window.setTimeout(() => {
        setIndex(target);
        setTurn(null);
        timerRef.current = null;
      }, 660);
    },
    [index, spreads, turn, isWide, opening]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') go('prev');
      if (e.key === 'ArrowRight') go('next');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  const jumpToPhoto = (photoId: string) => {
    if (opening !== 'open') return;
    const photoIdx = album.photos.findIndex((p) => p.id === photoId);
    if (photoIdx < 0) return;
    clearTurnTimers();
    setTurn(null);
    const pageIdx = photoIdx + 1;
    setIndex(isWide ? Math.floor(pageIdx / 2) : pageIdx);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) > 48) go(dx < 0 ? 'next' : 'prev');
  };

  const displayPages = turn ? turn.underlying : current;
  const leftNumber = turn
    ? turn.underlyingNumbers[0]
    : isWide
      ? index * 2 + 1
      : index + 1;
  const rightNumber = turn ? turn.underlyingNumbers[1] : index * 2 + 2;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#1E1008]/96 text-[#F8F1E4] sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`${album.title} album`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/12 px-4 py-3 sm:px-2">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/25 px-4 text-xs font-semibold transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All albums</span>
        </button>
        <div className="min-w-0 text-center">
          <p className="truncate font-serif text-base font-bold sm:text-lg">{album.title}</p>
          <p className="text-[11px] tabular-nums text-[#E3CFAF]">
            {isWide ? 'Spread' : 'Page'} {index + 1} / {spreads.length} · {album.badge}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close album"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <>
        <div
          className="book-stage relative flex min-h-0 flex-1 items-center justify-center px-2 py-4 sm:px-14"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <button
            type="button"
            onClick={() => go('prev')}
            disabled={!canPrev || Boolean(turn) || opening !== 'open'}
            aria-label="Previous page"
            className="absolute left-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#1E1008]/80 transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E] disabled:opacity-30 max-md:hidden"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            className={`book-spread ${isWide ? 'book-spread--wide' : 'book-spread--single'} ${
              opening !== 'open' ? 'book-spread--opening' : ''
            }`}
          >
            {isWide ? <span className="book-spine-shadow" aria-hidden="true" /> : null}
            <BookPage
              page={displayPages[0]}
              album={album}
              side="left"
              pageNumber={leftNumber}
            />
            {isWide ? (
              <BookPage
                page={displayPages[1] ?? {kind: 'end'}}
                album={album}
                side="right"
                pageNumber={rightNumber}
              />
            ) : null}
            {turn ? <BookLeaf turn={turn} album={album} /> : null}
            {opening !== 'open' ? (
              <OpeningCover
                album={album}
                phase={opening}
                isWide={isWide}
                firstPage={spreads[0][0]}
              />
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => go('next')}
            disabled={!canNext || Boolean(turn) || opening !== 'open'}
            aria-label="Next page"
            className="absolute right-3 top-1/2 z-10 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-[#1E1008]/80 transition-colors hover:border-[#E5B88E] hover:text-[#E5B88E] disabled:opacity-30 max-md:hidden"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="flex shrink-0 items-center justify-center gap-4 px-4 pb-2">
          <button
            type="button"
            onClick={() => go('prev')}
            disabled={!canPrev || Boolean(turn) || opening !== 'open'}
            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#E3CFAF] hover:text-[#F8F1E4] disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </button>
          <span className="text-[11px] tabular-nums text-[#C9AF91]">
            {index + 1} / {spreads.length}
          </span>
          <button
            type="button"
            onClick={() => go('next')}
            disabled={!canNext || Boolean(turn) || opening !== 'open'}
            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#E3CFAF] hover:text-[#F8F1E4] disabled:opacity-30"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {album.photos.length > 1 ? (
          <div className="flex shrink-0 gap-2 overflow-x-auto border-t border-white/12 px-4 py-3">
            {album.photos.map((photo, idx) => {
              const pageIdx = idx + 1;
              const target = isWide ? Math.floor(pageIdx / 2) : pageIdx;
              const active = target === index;
              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => jumpToPhoto(photo.id)}
                  aria-label={`Go to plate ${idx + 1}: ${photo.title}`}
                  aria-current={active ? 'true' : undefined}
                  className={`h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 transition-opacity sm:h-14 sm:w-20 ${
                    active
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
              );
            })}
          </div>
        ) : null}
      </>
    </div>
  );
}
