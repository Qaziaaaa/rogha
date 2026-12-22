import {useState} from 'react';
import {ROGHA_LOGO_PATH} from '../types/rogha';

/**
 * Enlarged circular claymorphic medallion showing the ENTIRE Rogha logo
 * (dove wingtip, full ROGHA wordmark, Pashto روغه, and subtitle) with zero clipping.
 */
export function RoghaLogoCircle({
  sizeClass = 'h-[72px] w-[72px]',
}: {
  sizeClass?: string;
}) {
  return (
    <span
      className={`clay-logo-ring relative inline-flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden p-[3px]`}
    >
      <img
        src={ROGHA_LOGO_PATH}
        alt="Rogha | A Community Club of Intellectuals"
        className="h-full w-full rounded-full object-contain"
      />
    </span>
  );
}

/**
 * Subtle single-line dove emblem echoing the dove in the original Rogha logo.
 */
export function DoveMark({className = 'w-6 h-6'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 48 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M36 12.5c-2.2-.5-4.3.1-5.8 1.6-2.4-4.8-7.4-8.3-13.5-9.8 1.5 3.1 1.8 6.4.8 9.2C13 11.4 8.5 10.6 4.5 11c2.4 3.4 6.2 6.3 10.9 7.8-2.6 2.1-4.8 5.2-6 8.8 3.6-.8 6.8-2.4 9.5-4.7 1.4 4.2 1.2 8.2-.2 11.6 3.5-2.6 6-6.2 7.5-10.3 3.9-.2 7.3-1.8 9.6-4.7 1.6-2 2.4-4.1 2.7-5.6 1-.2 2.1-.6 3-1.2-1.2-.5-2.3-.7-3.4-.5-.6-.5-1.3-.9-2.1-1.1"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="35.3" cy="14.3" r="0.9" fill="currentColor" />
    </svg>
  );
}

export function SectionDivider({className = ''}: {className?: string}) {
  return (
    <div className={`flex items-center gap-5 text-[#B86128]/75 ${className}`} aria-hidden="true">
      <div className="h-px flex-1 bg-[#D6C3A5]" />
      <DoveMark className="w-7 h-6" />
      <div className="h-px flex-1 bg-[#D6C3A5]" />
    </div>
  );
}

interface EditorialCoverProps {
  imageUrl?: string;
  title: string;
  subtitle?: string;
  dateLabel?: string;
  variant?: 'copper' | 'cream' | 'espresso';
  aspectClassName?: string;
  className?: string;
}

/**
 * Displays a real photograph when available, or a sculpted claymorphic plate
 * in the exact Rogha logo palette (cream damask, burnt copper, or deep espresso).
 */
export function EditorialCover({
  imageUrl,
  title,
  subtitle,
  dateLabel,
  variant = 'cream',
  aspectClassName = 'aspect-[16/10]',
  className = '',
}: EditorialCoverProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(imageUrl && imageUrl.trim() && !failed);

  if (showImage) {
    return (
      <div
        className={`relative overflow-hidden rounded-[20px] bg-[#E8DAC2] shadow-[0_6px_16px_-6px_rgba(61,33,18,0.1)] ${aspectClassName} ${className}`}
      >
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const surfaceClass =
    variant === 'copper'
      ? 'clay-surface-copper text-[#FFF8EE]'
      : variant === 'espresso'
      ? 'clay-surface-espresso text-[#F8F1E4]'
      : 'clay-surface text-[#3D2112]';

  const mutedClass =
    variant === 'copper'
      ? 'text-[#FFE6CE]'
      : variant === 'espresso'
      ? 'text-[#E3CFAF]'
      : 'text-[#755E4D]';

  const borderClass =
    variant === 'cream' ? 'border-[#D6C3A5]/80' : 'border-white/20';

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-5 sm:p-6 ${surfaceClass} ${aspectClassName} ${className}`}
    >
      <div className={`flex shrink-0 items-center justify-between gap-2 text-xs ${mutedClass}`}>
        <span className="font-pashto text-base leading-none" dir="rtl">
          روغه
        </span>
        {dateLabel ? <span className="truncate tabular-nums">{dateLabel}</span> : null}
      </div>

      <div className="my-auto min-h-0 py-2">
        <p className="line-clamp-2 font-serif text-lg sm:text-xl font-bold leading-[1.28]">
          {title}
        </p>
        {subtitle ? (
          <p
            className={`mt-1.5 line-clamp-2 max-w-md font-serif text-xs sm:text-sm italic leading-snug ${mutedClass}`}
          >
            {subtitle}
          </p>
        ) : null}
      </div>

      <div
        className={`flex shrink-0 items-center justify-between border-t pt-2.5 text-[11px] ${borderClass} ${mutedClass}`}
      >
        <span className="truncate">Discover · Learn · Connect</span>
        <DoveMark className="h-4 w-5 shrink-0 opacity-85" />
      </div>
    </div>
  );
}
