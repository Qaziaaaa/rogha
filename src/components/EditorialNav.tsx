import {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {NavLink, useLocation} from 'react-router-dom';

export interface NavItem {
  to: string;
  label: string;
  end: boolean;
}

interface IndicatorState {
  left: number;
  width: number;
  ready: boolean;
  isPreview: boolean;
}

/**
 * Editorial kinetic navigation bar:
 * - Physical gliding copper hairline with centered diamond ornament that slides
 *   and morphs width between routes on hover, then returns to the active route.
 * - Dual-layer clipped text roll on hover (curtain swap from walnut to espresso).
 * - Subtle focus dimming on sibling links while exploring the menu.
 */
export function EditorialNav({items}: {items: NavItem[]}) {
  const location = useLocation();
  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [hoveredTo, setHoveredTo] = useState<string | null>(null);
  const [indicator, setIndicator] = useState<IndicatorState>({
    left: 0,
    width: 0,
    ready: false,
    isPreview: false,
  });

  const activeItem =
    items.find((item) =>
      item.end
        ? location.pathname === item.to
        : location.pathname === item.to || location.pathname.startsWith(`${item.to}/`)
    ) ?? null;

  const targetTo = hoveredTo ?? activeItem?.to ?? null;

  const measure = useCallback(() => {
    const navEl = navRef.current;
    if (!navEl || !targetTo) {
      setIndicator((prev) => ({...prev, ready: false}));
      return;
    }
    const targetEl = linkRefs.current[targetTo];
    if (!targetEl) {
      setIndicator((prev) => ({...prev, ready: false}));
      return;
    }
    const navRect = navEl.getBoundingClientRect();
    const linkRect = targetEl.getBoundingClientRect();
    setIndicator({
      left: linkRect.left - navRect.left,
      width: linkRect.width,
      ready: true,
      isPreview: Boolean(hoveredTo && hoveredTo !== activeItem?.to),
    });
  }, [targetTo, hoveredTo, activeItem?.to]);

  useLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(navEl);
    window.addEventListener('resize', measure);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(measure);
    }
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure]);

  const isExploring = hoveredTo !== null;

  return (
    <nav
      ref={navRef}
      onMouseLeave={() => setHoveredTo(null)}
      className="relative hidden md:flex items-center gap-10"
      aria-label="Primary navigation"
    >
      {items.map((item) => {
        const isActive = activeItem?.to === item.to;
        const isHovered = hoveredTo === item.to;
        const isDimmed = isExploring && !isHovered;

        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            ref={(el) => {
              linkRefs.current[item.to] = el;
            }}
            onMouseEnter={() => setHoveredTo(item.to)}
            onFocus={() => setHoveredTo(item.to)}
            onBlur={() => setHoveredTo(null)}
            className={`editorial-nav-link group relative inline-flex items-center pb-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-[#B86128] ${
              isDimmed ? 'opacity-40' : 'opacity-100'
            }`}
          >
            {/* Dual-layer clipped kinetic text roll */}
            <span className="relative inline-grid overflow-hidden leading-[1.2]">
              <span
                className={`col-start-1 row-start-1 text-[14px] tracking-[0.015em] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isActive
                    ? 'font-semibold text-[#2C170B]'
                    : 'font-medium text-[#5C3723] group-hover:-translate-y-full'
                }`}
              >
                {item.label}
              </span>
              {!isActive ? (
                <span
                  aria-hidden="true"
                  className="col-start-1 row-start-1 translate-y-full font-serif text-[14px] italic font-normal text-[#B86128] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0"
                >
                  {item.label}
                </span>
              ) : null}
            </span>
          </NavLink>
        );
      })}

      {/* Floating magnetic hairline + centered copper diamond */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 flex items-center"
        style={{
          width: `${indicator.width}px`,
          transform: `translate3d(${indicator.left}px, 0, 0)`,
          opacity: indicator.ready ? 1 : 0,
          transition: indicator.ready
            ? 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), width 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease'
            : 'opacity 180ms ease',
        }}
      >
        <span
          className={`h-[1.5px] flex-1 rounded-full transition-colors duration-300 ${
            indicator.isPreview ? 'bg-[#B86128]/55' : 'bg-[#B86128]'
          }`}
        />
        <span
          className={`mx-1.5 h-[5px] w-[5px] shrink-0 rotate-45 transition-all duration-300 ${
            indicator.isPreview
              ? 'scale-75 bg-[#B86128]/65'
              : 'scale-100 bg-[#B86128]'
          }`}
        />
        <span
          className={`h-[1.5px] flex-1 rounded-full transition-colors duration-300 ${
            indicator.isPreview ? 'bg-[#B86128]/55' : 'bg-[#B86128]'
          }`}
        />
      </span>
    </nav>
  );
}
