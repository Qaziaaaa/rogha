import {useEffect, useState, type ReactNode} from 'react';
import {Link, NavLink, useLocation} from 'react-router-dom';
import {ArrowRight, Instagram, Mail, Menu, Phone, X} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {formatShortDate} from '../lib/api';
import {RoghaLogoCircle} from './DoveMark';
import {EditorialNav} from './EditorialNav';

const NAV_ITEMS = [
  {to: '/', label: 'Home', end: true},
  {to: '/events', label: 'Gatherings', end: false},
  {to: '/gallery', label: 'Gallery', end: false},
  {to: '/about', label: 'About', end: false},
];

export function Layout({children}: {children: ReactNode}) {
  const {featuredUpcoming, settings} = useRogha();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dismissedSlug, setDismissedSlug] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem('rogha_dismissed_announcement') || '';
    } catch {
      return '';
    }
  });
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    if (!location.hash) {
      window.scrollTo({top: 0, behavior: 'auto'});
    }
  }, [location.pathname, location.hash]);

  const hasOpenRegistration = Boolean(featuredUpcoming?.registrationOpen);
  const ctaTo = hasOpenRegistration ? '/register' : '/events';
  const ctaLabel = hasOpenRegistration ? 'Register' : 'Gatherings';

  const isAdminRoute = location.pathname.startsWith('/admin');
  const showAnnouncement = Boolean(
    featuredUpcoming && !isAdminRoute && dismissedSlug !== featuredUpcoming.slug
  );

  const handleDismissAnnouncement = () => {
    if (!featuredUpcoming) return;
    setDismissedSlug(featuredUpcoming.slug);
    try {
      window.sessionStorage.setItem('rogha_dismissed_announcement', featuredUpcoming.slug);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col text-[#3D2112]">
      {/* Clean 3-zone claymorphic top bar — hidden on mobile /admin so organizer portal feels like a native app */}
      <header className={`clay-nav sticky top-0 z-40 backdrop-blur-md ${isAdminRoute ? 'hidden md:block' : ''}`}>
        <div className="mx-auto flex h-[92px] max-w-[1200px] items-center justify-between gap-8 px-6 lg:px-8">
          {/* Zone 1: Full circular Rogha logo emblem, unclipped */}
          <Link
            to="/"
            aria-label="Rogha Home"
            className="shrink-0 transition-transform duration-200 hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B86128]"
          >
            <RoghaLogoCircle sizeClass="h-[76px] w-[76px]" />
          </Link>

          {/* Zone 2: Kinetic editorial navigation with sliding copper diamond indicator */}
          <EditorialNav items={NAV_ITEMS} />

          {/* Zone 3: Single claymorphic primary action + mobile menu */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to={ctaTo}
              className="clay-btn-primary hidden sm:inline-flex items-center justify-center px-6 py-2.5 text-[13px] font-semibold tracking-[0.01em] whitespace-nowrap shrink-0"
            >
              {ctaLabel}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="clay-btn-secondary inline-flex h-11 w-11 items-center justify-center md:hidden"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen ? (
          <nav
            className="mx-4 mb-4 rounded-[20px] p-4 clay-surface md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col divide-y divide-[#DFD0B8]">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({isActive}) =>
                    `flex items-center justify-between py-3.5 text-base transition-colors ${
                      isActive
                        ? 'font-semibold text-[#2C170B]'
                        : 'font-medium text-[#755E4D] hover:text-[#2C170B]'
                    }`
                  }
                >
                  {({isActive}) => (
                    <>
                      <span className={isActive ? 'font-serif italic text-[#2C170B]' : ''}>
                        {item.label}
                      </span>
                      {isActive ? (
                        <span
                          className="h-[6px] w-[6px] rotate-45 bg-[#B86128]"
                          aria-hidden="true"
                        />
                      ) : null}
                    </>
                  )}
                </NavLink>
              ))}
              <div className="pt-4">
                <Link
                  to={ctaTo}
                  className="clay-btn-primary flex min-h-[46px] w-full items-center justify-center px-5 py-2.5 text-sm font-semibold"
                >
                  {featuredUpcoming ? 'Register for next gathering' : 'Explore gatherings'}
                </Link>
              </div>
            </div>
          </nav>
        ) : null}
      </header>

      {/* Thin editorial announcement strip for the upcoming gathering */}
      {showAnnouncement && featuredUpcoming ? (
        <div
          role="region"
          aria-label="Upcoming event announcement"
          className="relative border-b border-[#B86128]/35 bg-[#341B0F] text-[#FAF4E8]"
        >
          <div className="mx-auto flex min-h-[38px] max-w-[1200px] items-center justify-center gap-x-3 gap-y-1 px-10 py-1.5 text-center text-[12px] sm:text-[13px]">
            <span
              className="hidden h-[5px] w-[5px] shrink-0 rotate-45 bg-[#E5B88E] sm:inline-block"
              aria-hidden="true"
            />
            <span className="shrink-0 font-semibold uppercase tracking-[0.06em] text-[#E5B88E]">
              Upcoming
            </span>
            <span className="hidden text-[#E5B88E]/45 sm:inline" aria-hidden="true">
              |
            </span>
            <Link
              to={`/events/${featuredUpcoming.slug}`}
              className="truncate font-serif text-[13px] font-normal text-[#FAF4E8] transition-colors hover:text-[#FFE6CE]"
            >
              {featuredUpcoming.title}
            </Link>
            {featuredUpcoming.date ? (
              <span className="hidden shrink-0 text-[#E3CFAF] tabular-nums md:inline">
                · {formatShortDate(featuredUpcoming.date)}
              </span>
            ) : null}
            <Link
              to={featuredUpcoming.registrationOpen ? '/register' : `/events/${featuredUpcoming.slug}`}
              className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#E5B88E] underline decoration-[#E5B88E]/45 underline-offset-4 transition-colors hover:text-[#FFF8EE] hover:decoration-[#FFF8EE] whitespace-nowrap"
            >
              <span>{featuredUpcoming.registrationOpen ? 'Register' : 'Details'}</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <button
            type="button"
            onClick={handleDismissAnnouncement}
            aria-label="Dismiss announcement"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#E3CFAF]/75 transition-colors hover:text-[#FFF8EE]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <main className="flex-1">{children}</main>

      <footer className={`mt-20 px-6 pb-10 lg:px-8 ${isAdminRoute ? 'hidden md:block' : ''}`}>
        <div className="clay-surface mx-auto max-w-[1200px] px-8 py-12 sm:px-12 sm:py-14">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand identity */}
            <div className="md:col-span-5">
              <div className="flex items-center gap-4">
                <RoghaLogoCircle sizeClass="h-[72px] w-[72px]" />
                <div>
                  <span className="font-pashto block text-2xl font-semibold text-[#3D2112]" dir="rtl">
                    روغه
                  </span>
                  <span className="mt-0.5 block text-xs font-medium text-[#B86128]">
                    Discover. Learn. Connect.
                  </span>
                </div>
              </div>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#5C3723]">
                {settings.communityStatement}
              </p>
              {settings.city ? (
                <p className="mt-2 text-xs text-[#755E4D]">{settings.city}</p>
              ) : null}
            </div>

            {/* Navigation */}
            <div className="md:col-span-3">
              <p className="font-serif text-base font-bold text-[#3D2112]">Explore</p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#5C3723]">
                <li>
                  <Link to="/" className="footer-link">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/events" className="footer-link">
                    Gatherings
                  </Link>
                </li>
                <li>
                  <Link to="/gallery" className="footer-link">
                    Gallery
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="footer-link">
                    About
                  </Link>
                </li>
              </ul>
            </div>

            {/* Connect */}
            <div className="md:col-span-4">
              <p className="font-serif text-base font-bold text-[#3D2112]">Connect</p>
              <div className="mt-4 space-y-3 text-sm text-[#5C3723]">
                {settings.instagramUrl ? (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2.5 transition-colors hover:text-[#B86128]"
                  >
                    <Instagram className="h-4 w-4 shrink-0 text-[#B86128]" />
                    <span>@rogha_pk on Instagram</span>
                  </a>
                ) : null}
                {settings.contactEmail ? (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="flex items-center gap-2.5 transition-colors hover:text-[#B86128]"
                  >
                    <Mail className="h-4 w-4 shrink-0 text-[#B86128]" />
                    <span>{settings.contactEmail}</span>
                  </a>
                ) : null}
                {settings.contactPhone ? (
                  <a
                    href={`tel:${settings.contactPhone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-2.5 transition-colors hover:text-[#B86128]"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-[#B86128]" />
                    <span className="tabular-nums">{settings.contactPhone}</span>
                  </a>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[#DFD0B8] pt-6 text-xs text-[#755E4D] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Rogha (روغه) · A Community Club of Intellectuals</p>
            <Link
              to="/admin"
              className="underline decoration-[#C8B294] underline-offset-4 transition-colors hover:text-[#3D2112]"
            >
              Organizer Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
