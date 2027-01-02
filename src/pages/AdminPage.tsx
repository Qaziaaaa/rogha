import {useCallback, useEffect, useState, type ComponentType, type FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {
  CalendarDays,
  ExternalLink,
  Eye,
  EyeOff,
  Images,
  Loader2,
  LogOut,
  Settings,
  Users,
} from 'lucide-react';
import {useRogha} from '../context/RoghaContext';
import {
  fetchAdminBootstrap,
  fetchAuthStatus,
  loginAdmin,
  setupAdmin,
} from '../lib/api';
import {RoghaLogoCircle} from '../components/DoveMark';
import {SeoHead} from '../components/SeoHead';
import {AdminAuthSkeleton, AdminTabSkeleton} from '../components/AdminSkeletons';
import {AdminEventsTab} from './admin/AdminEventsTab';
import {AdminRegistrationsTab} from './admin/AdminRegistrationsTab';
import {AdminGalleryTab} from './admin/AdminGalleryTab';
import {AdminSettingsTab} from './admin/AdminSettingsTab';
import type {
  EventRegistration,
  GalleryPhoto,
  RoghaEvent,
  SiteSettings,
} from '../types/rogha';
import {DEFAULT_SITE_SETTINGS} from '../types/rogha';

type AdminTab = 'events' | 'registrations' | 'gallery' | 'settings';

export function AdminPage() {
  const {adminEmail, isAdmin, setAdminSession, clearAdminSession, refreshPublicData} = useRogha();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [dbConnected, setDbConnected] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('events');
  const [events, setEvents] = useState<RoghaEvent[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({...DEFAULT_SITE_SETTINGS});
  const [loadingData, setLoadingData] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3000);
  }, []);

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((status) => {
        if (!active) return;
        setNeedsSetup(status.needsSetup);
        setDbConnected(status.dbConnected);
        if (!email && status.defaultEmail) setEmail(status.defaultEmail);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchAdminBootstrap();
      setEvents(data.events);
      setRegistrations(data.registrations);
      setGallery(data.gallery);
      setSettings(data.settings);
      setDbConnected(data.dbConnected);
    } catch {
      await clearAdminSession();
    } finally {
      setLoadingData(false);
    }
  }, [clearAdminSession]);

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    }
  }, [isAdmin, loadAdminData]);

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (needsSetup && password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = needsSetup
        ? await setupAdmin(email.trim(), password)
        : await loginAdmin(email.trim(), password);
      setAdminSession(res.email, res.token);
      setNeedsSetup(false);
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSync = useCallback(async () => {
    await Promise.all([loadAdminData(), refreshPublicData()]);
  }, [loadAdminData, refreshPublicData]);

  const adminSeo = (
    <SeoHead
      title="Organizer Portal | Rogha (روغه)"
      description="Private organizer portal for managing Rogha gatherings, registrations, and gallery photos."
      canonicalPath="/admin"
      noIndex
    />
  );

  if (checkingAuth) {
    return (
      <>
        {adminSeo}
        <AdminAuthSkeleton />
      </>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto flex min-h-[100dvh] md:min-h-[75vh] max-w-md flex-col justify-center px-5 py-10 sm:px-6 sm:py-16">
        {adminSeo}
        <div className="clay-surface p-7 sm:p-10">
          <div className="flex flex-col items-center text-center">
            <RoghaLogoCircle sizeClass="w-[124px]" />
            <h1 className="mt-5 font-serif text-3xl font-bold text-[#3D2112]">
              {needsSetup ? 'Set up admin login' : 'Organizer sign in'}
            </h1>
            <p className="mt-2 text-sm text-[#755E4D]">
              {needsSetup
                ? 'Create your admin password to manage gatherings, registrations, and gallery photos.'
                : 'Sign in to post announcements, upload photos, and approve registrations.'}
            </p>
          </div>

          <form onSubmit={handleAuthSubmit} className="mt-7 space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold text-[#5C3723]">
                Admin email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@rogha.pk"
                className="clay-input mt-1.5 min-h-[46px] w-full px-3.5 py-2.5 text-base text-[#3D2112] sm:text-sm"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-xs font-semibold text-[#5C3723]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  minLength={needsSetup ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={needsSetup ? 'At least 8 characters' : 'Enter password'}
                  className="clay-input min-h-[46px] w-full py-2.5 pl-3.5 pr-11 text-base text-[#3D2112] sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 inline-flex items-center justify-center px-3 text-[#755E4D] hover:text-[#3D2112] focus:outline-none"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {needsSetup ? (
              <div>
                <label htmlFor="admin-confirm" className="block text-xs font-semibold text-[#5C3723]">
                  Confirm password
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="admin-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="new-password"
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="clay-input min-h-[46px] w-full py-2.5 pl-3.5 pr-11 text-base text-[#3D2112] sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 inline-flex items-center justify-center px-3 text-[#755E4D] hover:text-[#3D2112] focus:outline-none"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            ) : null}

            {authError ? (
              <p className="text-xs font-medium text-[#963322]" role="alert">
                {authError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={authSubmitting}
              className="clay-btn-primary inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              {authSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{needsSetup ? 'Create admin account' : 'Sign in'}</span>
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link to="/" className="text-xs font-medium text-[#755E4D] hover:text-[#B86128]">
              Return to website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const upcomingCount = events.filter((e) => e.status === 'upcoming').length;
  const doneCount = events.filter((e) => e.status === 'done').length;
  const pendingCount = registrations.filter((r) => r.status === 'pending').length;

  const tabs: Array<{
    id: AdminTab;
    label: string;
    mobileLabel: string;
    icon: ComponentType<{className?: string}>;
    count?: number;
    badgeTone?: 'copper' | 'muted';
  }> = [
    {id: 'events', label: 'Events', mobileLabel: 'Events', icon: CalendarDays, count: events.length, badgeTone: 'muted'},
    {
      id: 'registrations',
      label: 'Registrations',
      mobileLabel: 'Requests',
      icon: Users,
      count: pendingCount || undefined,
      badgeTone: 'copper',
    },
    {id: 'gallery', label: 'Gallery', mobileLabel: 'Gallery', icon: Images, count: gallery.length, badgeTone: 'muted'},
    {id: 'settings', label: 'Settings', mobileLabel: 'Settings', icon: Settings},
  ];

  return (
    <div className="min-h-[100dvh] md:min-h-0">
      {adminSeo}

      {/* Compact native-style mobile app bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#DFD0B8] bg-[#FAF5EC]/95 px-4 py-3 backdrop-blur-md md:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <RoghaLogoCircle sizeClass="w-[70px] shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate font-serif text-base font-bold leading-tight text-[#3D2112]">
              Rogha Admin
            </h1>
            <p className="truncate text-[11px] text-[#755E4D]">{adminEmail}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <Link
            to="/"
            aria-label="View public website"
            className="clay-btn-secondary inline-flex h-10 w-10 items-center justify-center"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={() => void clearAdminSession()}
            aria-label="Sign out"
            className="clay-btn-secondary inline-flex h-10 w-10 items-center justify-center text-[#755E4D] hover:text-[#963322]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-[1160px] px-5 pb-32 pt-4 sm:px-6 md:py-8 md:pb-10 lg:px-8">
        {/* Desktop top bar */}
        <header className="clay-surface hidden items-center justify-between gap-4 p-5 md:flex">
          <div className="flex items-center gap-3.5">
            <RoghaLogoCircle sizeClass="w-[88px]" />
            <div>
              <h1 className="font-serif text-xl font-bold leading-tight text-[#3D2112]">
                Organizer Dashboard
              </h1>
              <p className="text-xs text-[#755E4D]">{adminEmail}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/"
              className="clay-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-4 text-xs font-semibold"
            >
              <span>View site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void clearAdminSession()}
              className="clay-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-4 text-xs font-semibold text-[#755E4D] hover:text-[#963322]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign out</span>
            </button>
          </div>
        </header>

        {/* Tappable 4-number quick-jump overview */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:mt-5 md:grid-cols-4">
          <button
            type="button"
            onClick={() => selectTab('events')}
            className={`clay-surface px-4 py-3 text-left transition-colors active:scale-[0.98] ${
              activeTab === 'events' ? 'border-[#B86128]/50' : ''
            }`}
          >
            <p className="text-[11px] font-medium text-[#755E4D]">Upcoming</p>
            <p className="mt-0.5 font-serif text-2xl font-bold text-[#3D2112] tabular-nums">
              {upcomingCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => selectTab('events')}
            className="clay-surface px-4 py-3 text-left transition-colors active:scale-[0.98]"
          >
            <p className="text-[11px] font-medium text-[#755E4D]">Past events</p>
            <p className="mt-0.5 font-serif text-2xl font-bold text-[#3D2112] tabular-nums">
              {doneCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => selectTab('registrations')}
            className={`clay-surface px-4 py-3 text-left transition-colors active:scale-[0.98] ${
              activeTab === 'registrations'
                ? 'border-[#B86128]/60'
                : pendingCount > 0
                ? 'border-[#E5C59A]'
                : ''
            }`}
          >
            <p className="text-[11px] font-medium text-[#755E4D]">Pending</p>
            <p className="mt-0.5 font-serif text-2xl font-bold text-[#B86128] tabular-nums">
              {pendingCount}
            </p>
          </button>
          <button
            type="button"
            onClick={() => selectTab('gallery')}
            className={`clay-surface px-4 py-3 text-left transition-colors active:scale-[0.98] ${
              activeTab === 'gallery' ? 'border-[#B86128]/50' : ''
            }`}
          >
            <p className="text-[11px] font-medium text-[#755E4D]">Photos</p>
            <p className="mt-0.5 font-serif text-2xl font-bold text-[#3D2112] tabular-nums">
              {gallery.length}
            </p>
          </button>
        </div>

        {/* Desktop horizontal tabs */}
        <nav
          className="mt-6 hidden items-center gap-2 border-b border-[#DFD0B8] pb-3 md:flex"
          aria-label="Organizer sections"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-[10px] px-4 text-sm font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'clay-btn-primary'
                    : 'text-[#5C3723] hover:bg-[#F3EAD9] hover:text-[#3D2112]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' ? (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#EADEC9] text-[#5C3723]'
                    }`}
                  >
                    {tab.count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Active tab content */}
        <div className="mt-5 md:mt-6">
          {loadingData ? (
            <AdminTabSkeleton tab={activeTab} />
          ) : activeTab === 'events' ? (
            <AdminEventsTab
              events={events}
              onChanged={handleSync}
              onToast={showToast}
            />
          ) : activeTab === 'registrations' ? (
            <AdminRegistrationsTab
              registrations={registrations}
              events={events}
              onChanged={handleSync}
              onToast={showToast}
            />
          ) : activeTab === 'gallery' ? (
            <AdminGalleryTab
              gallery={gallery}
              events={events}
              onChanged={handleSync}
              onToast={showToast}
            />
          ) : (
            <AdminSettingsTab
              settings={settings}
              dbConnected={dbConnected}
              onChanged={handleSync}
              onToast={showToast}
            />
          )}
        </div>
      </div>

      {/* Native-style fixed bottom tab bar on mobile */}
      <nav
        aria-label="Mobile organizer navigation"
        className="fixed inset-x-3 bottom-3 z-40 rounded-[20px] border border-[#DFD0B8] bg-[#FAF5EC]/95 pb-[env(safe-area-inset-bottom)] shadow-[0_12px_30px_-14px_rgba(44,23,11,0.35)] backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => selectTab(tab.id)}
                className={`relative flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 transition-colors active:bg-[#EFE4D0]/70 ${
                  active ? 'text-[#B86128]' : 'text-[#755E4D]'
                }`}
              >
                {active ? (
                  <span
                    className="absolute top-0 h-[3px] w-10 rounded-b-full bg-[#B86128]"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-[22px] w-[22px]" />
                  {tab.badgeTone === 'copper' && typeof tab.count === 'number' && tab.count > 0 ? (
                    <span className="absolute -right-2.5 -top-1.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-[#B86128] px-1 text-[10px] font-bold text-white tabular-nums">
                      {tab.count > 99 ? '99+' : tab.count}
                    </span>
                  ) : null}
                </span>
                <span className={`text-[11px] leading-none ${active ? 'font-bold' : 'font-medium'}`}>
                  {tab.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {toast ? (
        <div
          role="status"
          className="fixed bottom-[82px] left-4 right-4 z-50 rounded-[12px] bg-[#3D2112] px-4 py-3 text-center text-sm font-medium text-[#FAF5EC] shadow-lg md:bottom-6 md:left-auto md:right-6 md:w-auto md:text-left"
        >
          {toast}
        </div>
      ) : null}
    </div>
  );
}
