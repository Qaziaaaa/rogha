import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {fetchPublicBootstrap, logoutAdmin, setAdminToken} from '../lib/api';
import {
  DEFAULT_SITE_SETTINGS,
  type GalleryPhoto,
  type RoghaEvent,
  type SiteSettings,
} from '../types/rogha';

interface RoghaContextValue {
  adminEmail: string | null;
  isAdmin: boolean;
  setAdminSession: (email: string, token: string) => void;
  clearAdminSession: () => Promise<void>;
  events: RoghaEvent[];
  upcomingEvents: RoghaEvent[];
  doneEvents: RoghaEvent[];
  featuredUpcoming: RoghaEvent | null;
  gallery: GalleryPhoto[];
  settings: SiteSettings;
  loadingPublic: boolean;
  publicError: string | null;
  refreshPublicData: () => Promise<void>;
}

const RoghaContext = createContext<RoghaContextValue | null>(null);

export function RoghaProvider({children}: {children: ReactNode}) {
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const [events, setEvents] = useState<RoghaEvent[]>([]);
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [settings, setSettings] = useState<SiteSettings>({...DEFAULT_SITE_SETTINGS});
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);

  const setAdminSession = useCallback((email: string, token: string) => {
    setAdminToken(token);
    setAdminEmail(email);
  }, []);

  const clearAdminSession = useCallback(async () => {
    await logoutAdmin();
    setAdminEmail(null);
  }, []);

  const refreshPublicData = useCallback(async () => {
    setLoadingPublic(true);
    setPublicError(null);
    try {
      const data = await fetchPublicBootstrap();
      setEvents(data.events);
      setGallery(data.gallery);
      setSettings(data.settings);
    } catch {
      setPublicError('Unable to load gatherings right now. Please try again shortly.');
    } finally {
      setLoadingPublic(false);
    }
  }, []);

  useEffect(() => {
    void refreshPublicData();
  }, [refreshPublicData]);

  const upcomingEvents = events.filter((e) => e.status === 'upcoming');
  const doneEvents = events.filter((e) => e.status === 'done');
  const featuredUpcoming =
    upcomingEvents.find((e) => e.featured) ?? upcomingEvents[0] ?? null;

  return (
    <RoghaContext.Provider
      value={{
        adminEmail,
        isAdmin: Boolean(adminEmail),
        setAdminSession,
        clearAdminSession,
        events,
        upcomingEvents,
        doneEvents,
        featuredUpcoming,
        gallery,
        settings,
        loadingPublic,
        publicError,
        refreshPublicData,
      }}
    >
      {children}
    </RoghaContext.Provider>
  );
}

export function useRogha(): RoghaContextValue {
  const ctx = useContext(RoghaContext);
  if (!ctx) throw new Error('useRogha must be used inside RoghaProvider');
  return ctx;
}
