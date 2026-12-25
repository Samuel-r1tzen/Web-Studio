import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  LayoutGrid,
  List,
  Search,
} from 'lucide-react';
import { AboutSection } from './components/AboutSection';
import { AdminPortalPage } from './components/AdminPortalPage';
import { IntroLoader } from './components/MonitorLoader';
import { PreviewModal } from './components/PreviewModal';
import { ReviewCard } from './components/ReviewCard';
import { isSafeHref, SocialIcon } from './components/SocialIcon';
import { TileTransition } from './components/TileTransition';
import { WebsiteCard } from './components/WebsiteCard';
import {
  DEFAULT_STUDIO_PROFILE,
  INITIAL_HOSTED_SITES,
} from './data/showcaseSites';
import {
  checkIsStudioAdmin,
  deleteClientReviewFromDb,
  deleteHostedSiteFromDb,
  fetchStudioSnapshot,
  saveClientReviewToDb,
  saveHostedSiteToDb,
  saveStudioProfileToDb,
  updateReviewHiddenInDb,
  updateSiteVisibilityInDb,
} from './lib/studioStore';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import {
  ClientReview,
  HostedSite,
  SiteCategory,
  StudioProfile,
} from './types/studio';

const LOGO_SRC = '/assets/aistudio/samuel-studios-profile-picture_a9a85e8f.png';
const STORAGE_SITES_KEY = 'samuel_studios_custom_sites_v1';
const STORAGE_OVERRIDES_KEY = 'samuel_studios_site_overrides_v1';
const STORAGE_PROFILE_KEY = 'samuel_studios_profile_v1';
const STORAGE_REVIEWS_KEY = 'samuel_studios_reviews_v1';
const STORAGE_MIGRATED_KEY = 'samuel_studios_profile_migrated_v2';

function writeStorage(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

const CATEGORIES: SiteCategory[] = [
  'All',
  'Product',
  'Editorial',
  'E-Commerce',
  'Architecture',
  'Interactive',
];

type PageView = 'home' | 'collection' | 'about' | 'socials';

function isAdminPath(): boolean {
  if (typeof window === 'undefined') return false;
  const p = window.location.pathname.replace(/\/+$/, '');
  const h = window.location.hash.replace(/\/+$/, '');
  return p === '/admin' || h === '#/admin';
}

function loadStoredCustomSites(): HostedSite[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_SITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredOverrides(): Record<string, Partial<HostedSite>> {
  try {
    const raw = window.localStorage.getItem(STORAGE_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadStoredProfile(): StudioProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_PROFILE_KEY);
    if (!raw) return DEFAULT_STUDIO_PROFILE;
    const parsed = JSON.parse(raw);
    const alreadyMigrated =
      window.localStorage.getItem(STORAGE_MIGRATED_KEY) === '1';

    const fullName =
      !alreadyMigrated && parsed.fullName === 'Samuel Roberts'
        ? 'Samuel Robert'
        : parsed.fullName ?? DEFAULT_STUDIO_PROFILE.fullName;
    const tagline =
      !alreadyMigrated && parsed.tagline === 'The Web Studio by Samuel Roberts'
        ? 'The Web Studio by Samuel Robert'
        : parsed.tagline ?? DEFAULT_STUDIO_PROFILE.tagline;
    const foundedYear =
      !alreadyMigrated && parsed.foundedYear === '2024'
        ? '2026'
        : parsed.foundedYear ?? DEFAULT_STUDIO_PROFILE.foundedYear;

    if (!alreadyMigrated) {
      window.localStorage.setItem(STORAGE_MIGRATED_KEY, '1');
    }

    return {
      ...DEFAULT_STUDIO_PROFILE,
      ...parsed,
      fullName,
      tagline,
      foundedYear,
      heroDescription:
        typeof parsed.heroDescription === 'string'
          ? parsed.heroDescription
          : DEFAULT_STUDIO_PROFILE.heroDescription,
      websitesDisplayCount:
        typeof parsed.websitesDisplayCount === 'string'
          ? parsed.websitesDisplayCount
          : DEFAULT_STUDIO_PROFILE.websitesDisplayCount,
      industriesServedCount:
        typeof parsed.industriesServedCount === 'string'
          ? parsed.industriesServedCount
          : DEFAULT_STUDIO_PROFILE.industriesServedCount,
      socials: Array.isArray(parsed.socials)
        ? parsed.socials
        : DEFAULT_STUDIO_PROFILE.socials,
    };
  } catch {
    return DEFAULT_STUDIO_PROFILE;
  }
}

function loadStoredReviews(): ClientReview[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_REVIEWS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function TypedName({ text, active }: { text: string; active: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!active) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setCount(text.length);
      return;
    }

    setCount(0);
    let idx = 0;
    const timer = window.setInterval(() => {
      idx += 1;
      setCount(idx);
      if (idx >= text.length) {
        window.clearInterval(timer);
      }
    }, 68);

    return () => window.clearInterval(timer);
  }, [text, active]);

  return (
    <span className="inline-flex items-baseline">
      <span>{text.slice(0, count)}</span>
      <span
        className="studio-caret inline-block w-[3px] h-[0.82em] bg-[#5b8def] ml-1.5 translate-y-[0.06em]"
        aria-hidden="true"
      />
    </span>
  );
}

export default function App() {
  const [onAdminRoute, setOnAdminRoute] = useState<boolean>(() => isAdminPath());
  const [showIntro, setShowIntro] = useState<boolean>(() => !isAdminPath());
  const [introFinishedOnce, setIntroFinishedOnce] = useState<boolean>(() =>
    isAdminPath()
  );

  // Separate page view state (switched cleanly behind the tiling-up transition)
  const [currentPage, setCurrentPage] = useState<PageView>('home');
  const [tileActive, setTileActive] = useState(false);
  const [tileKey, setTileKey] = useState(0);
  const [pendingPage, setPendingPage] = useState<PageView | null>(null);

  const [customSites, setCustomSites] = useState<HostedSite[]>([]);
  const [siteOverrides, setSiteOverrides] = useState<
    Record<string, Partial<HostedSite>>
  >({});
  const [profile, setProfile] = useState<StudioProfile>(DEFAULT_STUDIO_PROFILE);
  const [reviews, setReviews] = useState<ClientReview[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [activeCategory, setActiveCategory] = useState<SiteCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [previewSiteId, setPreviewSiteId] = useState<string | null>(null);

  // Admin auth state (Supabase Auth when configured; session-only password otherwise)
  const [sessionPasswordHash, setSessionPasswordHash] = useState<string | null>(
    null
  );
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [passwordRecovery, setPasswordRecovery] = useState<boolean>(
    () =>
      typeof window !== 'undefined' &&
      window.location.hash.includes('type=recovery')
  );

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const refreshFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const res = await fetchStudioSnapshot();
    if (res.ok) {
      setProfile(res.data.profile);
      setCustomSites(res.data.sites);
      setSiteOverrides({});
      setReviews(res.data.reviews);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCustomSites(loadStoredCustomSites());
      setSiteOverrides(loadStoredOverrides());
      setProfile(loadStoredProfile());
      setReviews(loadStoredReviews());
      setHydrated(true);
      return;
    }

    let cancelled = false;
    (async () => {
      const res = await fetchStudioSnapshot();
      if (cancelled) return;
      if (res.ok) {
        setProfile(res.data.profile);
        setCustomSites(res.data.sites);
        setReviews(res.data.reviews);
      }
      setHydrated(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Keep Supabase Auth session & admin membership synced
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;

    const applySession = async (userId: string | null, email: string | null) => {
      if (!userId) {
        if (!active) return;
        setAdminUnlocked(false);
        setAdminEmail(null);
        setAuthLoading(false);
        return;
      }
      const allowed = await checkIsStudioAdmin(userId);
      if (!active) return;
      setAdminUnlocked(allowed);
      setAdminEmail(allowed ? email : null);
      setAuthLoading(false);
      if (allowed) {
        await refreshFromSupabase();
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user ?? null;
      void applySession(user?.id ?? null, user?.email ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecovery(true);
        setOnAdminRoute(true);
      }
      const user = session?.user ?? null;
      void applySession(user?.id ?? null, user?.email ?? null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [refreshFromSupabase]);

  // Live Realtime updates when connected to Supabase so profile edits appear everywhere immediately
  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) return;

    const channel = client
      .channel('studio-live-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'studio_profile' },
        () => {
          void refreshFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'hosted_sites' },
        () => {
          void refreshFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'client_reviews' },
        () => {
          void refreshFromSupabase();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [refreshFromSupabase]);

  // Keep multiple open tabs (e.g. /admin and /) in sync immediately in local mode
  useEffect(() => {
    if (isSupabaseConfigured) return;
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_SITES_KEY) {
        setCustomSites(loadStoredCustomSites());
      } else if (e.key === STORAGE_OVERRIDES_KEY) {
        setSiteOverrides(loadStoredOverrides());
      } else if (e.key === STORAGE_PROFILE_KEY) {
        setProfile(loadStoredProfile());
      } else if (e.key === STORAGE_REVIEWS_KEY) {
        setReviews(loadStoredReviews());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Keep browser tab title synced with the edited studio tagline/wordmark
  useEffect(() => {
    const nextTitle = profile.tagline.trim() || profile.wordmark.trim();
    if (nextTitle) {
      document.title = nextTitle;
    }
  }, [profile.tagline, profile.wordmark]);

  useEffect(() => {
    const syncRoute = () => {
      setOnAdminRoute(isAdminPath());
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  useEffect(() => {
    if (!hydrated || isSupabaseConfigured) return;
    writeStorage(STORAGE_SITES_KEY, customSites);
  }, [customSites, hydrated]);

  useEffect(() => {
    if (!hydrated || isSupabaseConfigured) return;
    writeStorage(STORAGE_OVERRIDES_KEY, siteOverrides);
  }, [siteOverrides, hydrated]);

  useEffect(() => {
    if (!hydrated || isSupabaseConfigured) return;
    writeStorage(STORAGE_PROFILE_KEY, profile);
  }, [profile, hydrated]);

  useEffect(() => {
    if (!hydrated || isSupabaseConfigured) return;
    writeStorage(STORAGE_REVIEWS_KEY, reviews);
  }, [reviews, hydrated]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2400);
  }, []);

  const allSites = useMemo(() => {
    const base = [...customSites, ...INITIAL_HOSTED_SITES];
    return base.map((site) => {
      const override = siteOverrides[site.id];
      return override ? { ...site, ...override } : site;
    });
  }, [customSites, siteOverrides]);

  const publicSites = useMemo(
    () => allSites.filter((s) => !s.isPrivate),
    [allSites]
  );

  const filteredPublicSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publicSites.filter((site) => {
      const matchesCategory =
        activeCategory === 'All' || site.category === activeCategory;
      const matchesQuery =
        !q ||
        site.title.toLowerCase().includes(q) ||
        site.summary.toLowerCase().includes(q) ||
        site.client.toLowerCase().includes(q) ||
        site.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [publicSites, activeCategory, searchQuery]);

  const previewIndex = useMemo(() => {
    if (!previewSiteId) return -1;
    return filteredPublicSites.findIndex((s) => s.id === previewSiteId);
  }, [filteredPublicSites, previewSiteId]);

  const previewSite = useMemo(() => {
    if (!previewSiteId) return null;
    const match = allSites.find((s) => s.id === previewSiteId);
    if (!match || match.isPrivate) return null;
    return match;
  }, [previewSiteId, allSites]);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    setIntroFinishedOnce(true);
  }, []);

  // Logo click goes directly to Home with NO tiling-up animation
  const handleLogoClick = useCallback(() => {
    setCurrentPage('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Top nav options show the staggered tiling-up transition and swap to that dedicated page
  // (skipped when already on that page or while a transition is active)
  const navigateWithTiles = useCallback(
    (target: PageView) => {
      if (tileActive || target === currentPage) return;
      setPendingPage(target);
      setTileKey((k) => k + 1);
      setTileActive(true);
    },
    [tileActive, currentPage]
  );

  const handleTileCovered = useCallback(() => {
    if (!pendingPage) return;
    setCurrentPage(pendingPage);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pendingPage]);

  const handleTileDone = useCallback(() => {
    setTileActive(false);
    setPendingPage(null);
  }, []);

  const handleBackToSite = useCallback(() => {
    window.history.pushState({}, '', '/');
    setOnAdminRoute(false);
    setCurrentPage('home');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleSaveSite = useCallback(
    async (site: HostedSite) => {
      const isExistingCustom = customSites.some((s) => s.id === site.id);
      const isExistingStarter = INITIAL_HOSTED_SITES.some(
        (s) => s.id === site.id
      );

      if (isSupabaseConfigured) {
        const res = await saveHostedSiteToDb(site);
        if (!res.ok) {
          showToast(res.error || 'Could not save website');
          return;
        }
        setCustomSites((prev) => {
          const exists = prev.some((s) => s.id === res.data.id);
          return exists
            ? prev.map((s) => (s.id === res.data.id ? res.data : s))
            : [res.data, ...prev];
        });
        showToast(
          res.data.isPrivate
            ? `Saved "${res.data.title}" privately`
            : isExistingCustom
              ? `Updated "${res.data.title}"`
              : `Published "${res.data.title}"`
        );
        return;
      }

      if (isExistingCustom) {
        const next = customSites.map((s) => (s.id === site.id ? site : s));
        setCustomSites(next);
        writeStorage(STORAGE_SITES_KEY, next);
        showToast(`Updated "${site.title}"`);
      } else if (isExistingStarter) {
        const next = { ...siteOverrides, [site.id]: site };
        setSiteOverrides(next);
        writeStorage(STORAGE_OVERRIDES_KEY, next);
        showToast(`Saved design for "${site.title}"`);
      } else {
        const next = [site, ...customSites];
        setCustomSites(next);
        writeStorage(STORAGE_SITES_KEY, next);
        showToast(
          site.isPrivate
            ? `Saved "${site.title}" privately`
            : `Published "${site.title}"`
        );
      }
    },
    [customSites, siteOverrides, showToast]
  );

  const handleToggleVisibility = useCallback(
    async (siteId: string) => {
      const current = allSites.find((s) => s.id === siteId);
      if (!current) return;
      const nextPrivate = !current.isPrivate;

      if (isSupabaseConfigured) {
        const res = await updateSiteVisibilityInDb(siteId, nextPrivate);
        if (!res.ok) {
          showToast(res.error || 'Could not update visibility');
          return;
        }
        setCustomSites((prev) =>
          prev.map((s) =>
            s.id === siteId ? { ...s, isPrivate: nextPrivate } : s
          )
        );
        showToast(
          nextPrivate
            ? `"${current.title}" is now private`
            : `"${current.title}" is now public`
        );
        return;
      }

      const isCustom = customSites.some((s) => s.id === siteId);
      if (isCustom) {
        const next = customSites.map((s) =>
          s.id === siteId ? { ...s, isPrivate: nextPrivate } : s
        );
        setCustomSites(next);
        writeStorage(STORAGE_SITES_KEY, next);
      } else {
        const next = {
          ...siteOverrides,
          [siteId]: { ...(siteOverrides[siteId] || {}), isPrivate: nextPrivate },
        };
        setSiteOverrides(next);
        writeStorage(STORAGE_OVERRIDES_KEY, next);
      }
      showToast(
        nextPrivate
          ? `"${current.title}" is now private`
          : `"${current.title}" is now public`
      );
    },
    [allSites, customSites, siteOverrides, showToast]
  );

  const handleDeleteSite = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured) {
        const res = await deleteHostedSiteFromDb(id);
        if (!res.ok) {
          showToast(res.error || 'Could not delete website');
          return;
        }
        setCustomSites((prev) => prev.filter((s) => s.id !== id));
        if (previewSiteId === id) setPreviewSiteId(null);
        showToast('Deleted website');
        return;
      }

      const nextSites = customSites.filter((s) => s.id !== id);
      setCustomSites(nextSites);
      writeStorage(STORAGE_SITES_KEY, nextSites);
      const nextOverrides = { ...siteOverrides };
      delete nextOverrides[id];
      setSiteOverrides(nextOverrides);
      writeStorage(STORAGE_OVERRIDES_KEY, nextOverrides);
      if (previewSiteId === id) setPreviewSiteId(null);
      showToast('Deleted website');
    },
    [customSites, siteOverrides, previewSiteId, showToast]
  );

  const handleSaveProfile = useCallback(
    async (next: StudioProfile): Promise<{ ok: boolean; error?: string }> => {
      if (isSupabaseConfigured) {
        const res = await saveStudioProfileToDb(next);
        if (!res.ok) {
          showToast(res.error || 'Could not save profile');
          return { ok: false, error: res.error };
        }
        setProfile(res.data);
        showToast('Profile published live');
        return { ok: true };
      }

      setProfile(next);
      writeStorage(STORAGE_PROFILE_KEY, next);
      showToast('Profile saved in this browser');
      return { ok: true };
    },
    [showToast]
  );

  const handleSaveReview = useCallback(
    async (review: ClientReview) => {
      if (isSupabaseConfigured) {
        const res = await saveClientReviewToDb(review);
        if (!res.ok) {
          showToast(res.error || 'Could not save review');
          return;
        }
        setReviews((prev) => {
          const exists = prev.some((r) => r.id === res.data.id);
          return exists
            ? prev.map((r) => (r.id === res.data.id ? res.data : r))
            : [res.data, ...prev];
        });
        showToast('Review saved');
        return;
      }

      setReviews((prev) => {
        const exists = prev.some((r) => r.id === review.id);
        const next = exists
          ? prev.map((r) => (r.id === review.id ? review : r))
          : [review, ...prev];
        writeStorage(STORAGE_REVIEWS_KEY, next);
        return next;
      });
      showToast('Review saved');
    },
    [showToast]
  );

  const handleToggleReviewHidden = useCallback(
    async (id: string) => {
      const current = reviews.find((r) => r.id === id);
      if (!current) return;
      const nextHidden = !current.hidden;

      if (isSupabaseConfigured) {
        const res = await updateReviewHiddenInDb(id, nextHidden);
        if (!res.ok) {
          showToast(res.error || 'Could not update review');
          return;
        }
        setReviews((prev) =>
          prev.map((r) => (r.id === id ? { ...r, hidden: nextHidden } : r))
        );
        showToast('Review visibility updated');
        return;
      }

      setReviews((prev) => {
        const next = prev.map((r) =>
          r.id === id ? { ...r, hidden: nextHidden } : r
        );
        writeStorage(STORAGE_REVIEWS_KEY, next);
        return next;
      });
      showToast('Review visibility updated');
    },
    [reviews, showToast]
  );

  const handleDeleteReview = useCallback(
    async (id: string) => {
      if (isSupabaseConfigured) {
        const res = await deleteClientReviewFromDb(id);
        if (!res.ok) {
          showToast(res.error || 'Could not delete review');
          return;
        }
        setReviews((prev) => prev.filter((r) => r.id !== id));
        showToast('Review deleted');
        return;
      }

      setReviews((prev) => {
        const next = prev.filter((r) => r.id !== id);
        writeStorage(STORAGE_REVIEWS_KEY, next);
        return next;
      });
      showToast('Review deleted');
    },
    [showToast]
  );

  const handleSupabaseSignIn = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured.' };
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      const userId = data.user?.id;
      const allowed = userId ? await checkIsStudioAdmin(userId) : false;
      if (!allowed) {
        await supabase.auth.signOut();
        return {
          ok: false,
          error: 'This account is not listed in public.admin_users yet.',
        };
      }
      setAdminUnlocked(true);
      setAdminEmail(data.user?.email ?? email);
      await refreshFromSupabase();
      showToast('Signed in to Admin Portal');
      return { ok: true };
    },
    [refreshFromSupabase, showToast]
  );

  const handleSupabaseResetPassword = useCallback(
    async (email: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured.' };
      }
      const redirectTo = `${window.location.origin}/admin`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      showToast('Password reset email sent');
      return { ok: true };
    },
    [showToast]
  );

  const handleSupabaseUpdatePassword = useCallback(
    async (newPassword: string): Promise<{ ok: boolean; error?: string }> => {
      if (!supabase) {
        return { ok: false, error: 'Supabase is not configured.' };
      }
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        return { ok: false, error: error.message };
      }
      setPasswordRecovery(false);
      if (window.location.hash.includes('type=recovery')) {
        window.history.replaceState({}, '', '/admin');
      }
      const userId = data.user?.id;
      const allowed = userId ? await checkIsStudioAdmin(userId) : false;
      if (!allowed) {
        await supabase.auth.signOut();
        setAdminUnlocked(false);
        setAdminEmail(null);
        showToast('Password updated');
        return { ok: true };
      }
      setAdminUnlocked(true);
      setAdminEmail(data.user?.email ?? null);
      await refreshFromSupabase();
      showToast('Password updated');
      return { ok: true };
    },
    [refreshFromSupabase, showToast]
  );

  const handleCancelPasswordRecovery = useCallback(async () => {
    setPasswordRecovery(false);
    if (window.location.hash.includes('type=recovery')) {
      window.history.replaceState({}, '', '/admin');
    }
    if (isSupabaseConfigured && supabase && !adminUnlocked) {
      await supabase.auth.signOut();
    }
  }, [adminUnlocked]);

  const handleAdminLockOrSignOut = useCallback(async () => {
    setPasswordRecovery(false);
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      setAdminUnlocked(false);
      setAdminEmail(null);
      await refreshFromSupabase();
      showToast('Signed out');
      return;
    }
    setAdminUnlocked(false);
    showToast('Portal locked');
  }, [refreshFromSupabase, showToast]);

  const visibleReviews = useMemo(
    () => reviews.filter((r) => !r.hidden),
    [reviews]
  );

  const handlePrevPreview = useCallback(() => {
    if (filteredPublicSites.length < 2) return;
    const nextIdx =
      previewIndex <= 0 ? filteredPublicSites.length - 1 : previewIndex - 1;
    setPreviewSiteId(filteredPublicSites[nextIdx].id);
  }, [filteredPublicSites, previewIndex]);

  const handleNextPreview = useCallback(() => {
    if (filteredPublicSites.length < 2) return;
    const nextIdx =
      previewIndex >= filteredPublicSites.length - 1 ? 0 : previewIndex + 1;
    setPreviewSiteId(filteredPublicSites[nextIdx].id);
  }, [filteredPublicSites, previewIndex]);

  const handleCopyHandle = useCallback(
    async (id: string, handle: string) => {
      try {
        await navigator.clipboard.writeText(handle);
        setCopiedId(id);
        showToast(`Copied ${handle}`);
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === id ? null : prev));
        }, 1800);
      } catch {
        showToast(handle);
      }
    },
    [showToast]
  );

  const summaryStats = useMemo(
    () =>
      [
        profile.websitesDisplayCount.trim() !== ''
          ? {
              label: 'Websites on display',
              value: profile.websitesDisplayCount.trim(),
            }
          : null,
        profile.industriesServedCount.trim() !== ''
          ? {
              label: 'Industries served',
              value: profile.industriesServedCount.trim(),
            }
          : null,
        profile.foundedYear.trim() !== ''
          ? {
              label: 'Studio founded',
              value: profile.foundedYear.trim(),
            }
          : null,
      ].filter(Boolean) as { label: string; value: string }[],
    [
      profile.websitesDisplayCount,
      profile.industriesServedCount,
      profile.foundedYear,
    ]
  );

  /* ---------- SEPARATE /admin PORTAL ROUTE ---------- */
  if (onAdminRoute) {
    return (
      <>
        <AdminPortalPage
          isSupabaseMode={isSupabaseConfigured}
          adminEmail={adminEmail}
          authLoading={authLoading}
          passwordRecovery={passwordRecovery}
          unlocked={adminUnlocked}
          hasSessionPassword={sessionPasswordHash !== null}
          sessionPasswordHash={sessionPasswordHash}
          onSupabaseSignIn={handleSupabaseSignIn}
          onSupabaseResetPassword={handleSupabaseResetPassword}
          onSupabaseUpdatePassword={handleSupabaseUpdatePassword}
          onCancelPasswordRecovery={handleCancelPasswordRecovery}
          onSetSessionUnlock={(hash) => {
            setSessionPasswordHash(hash);
            setAdminUnlocked(true);
            showToast('Portal unlocked for this session');
          }}
          onUnlock={() => {
            setAdminUnlocked(true);
            showToast('Portal unlocked');
          }}
          onLock={() => {
            void handleAdminLockOrSignOut();
          }}
          onClearSessionPassword={() => {
            setSessionPasswordHash(null);
            setAdminUnlocked(false);
            showToast('Session password cleared');
          }}
          onBackToSite={handleBackToSite}
          allSites={allSites}
          onSaveSite={handleSaveSite}
          onToggleVisibility={handleToggleVisibility}
          onDeleteSite={handleDeleteSite}
          profile={profile}
          onSaveProfile={handleSaveProfile}
          reviews={reviews}
          onSaveReview={handleSaveReview}
          onToggleReviewHidden={handleToggleReviewHidden}
          onDeleteReview={handleDeleteReview}
        />

        {toast && (
          <div
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-md bg-[#14171c] border border-[#5b8def]/60 font-jetbrains text-xs text-[#f4f5f7] shadow-xl whitespace-nowrap"
            role="status"
            aria-live="polite"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  /* ---------- PUBLIC MULTI-VIEW STUDIO (/) ---------- */
  return (
    <div className="min-h-screen flex flex-col bg-[#05060a] text-[#f4f5f7] font-archivo-body">
      {/* Full-screen Build Monitor Icon SVG Intro Loader */}
      <IntroLoader
        visible={showIntro}
        onComplete={handleIntroComplete}
        replayKey={0}
      />

      {/* Top Navigation Bar (Strict 3-Zone Contract; NO Portal button) */}
      <header className="sticky top-0 z-30 bg-[#05060a]/90 backdrop-blur-md border-b border-[#262a32]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark + logo PNG (returns Home with NO tiling transition) */}
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center gap-3 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img
              src={LOGO_SRC}
              alt="Samuel Studios logo"
              className="w-8 h-8 rounded-full object-cover border border-[#262a32] shrink-0"
            />
            <span className="font-archivo-wide text-sm sm:text-base text-[#f4f5f7] tracking-[-0.01em] whitespace-nowrap">
              {profile.wordmark}
            </span>
          </button>

          {/* Zone 2: Page switcher links (tiling-up transition swaps the page!) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 font-jetbrains text-xs"
          >
            {(
              [
                { id: 'collection', label: 'Collection' },
                { id: 'about', label: 'About' },
                { id: 'socials', label: 'Socials' },
              ] as const
            ).map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateWithTiles(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#f4f5f7] font-bold'
                      : 'text-[#a8adb6] hover:text-[#f4f5f7]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      className="absolute left-0 right-0 -bottom-[1px] h-[2px] bg-[#5b8def]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary public action */}
          <button
            type="button"
            onClick={() => navigateWithTiles('socials')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start a project
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        {/* HOME PAGE */}
        {currentPage === 'home' && (
          <>
            <section className="relative flex-1 bg-[#0c0e12] border-b border-[#262a32] studio-grid-bg overflow-hidden flex items-center">
              <div className="max-w-[1360px] w-full mx-auto px-5 sm:px-8 py-14 sm:py-20 lg:py-24">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                  {/* Left: Intro Headline & CTA */}
                  <div className="lg:col-span-7 flex flex-col justify-between gap-10">
                    <div>
                      <p className="font-jetbrains text-xs sm:text-sm text-[#a8adb6] mb-5">
                        <span className="text-[#7ea2ea] mr-2">//</span>
                        {profile.tagline}
                      </p>
                      <h1 className="font-archivo-intro text-[clamp(2.35rem,4.5vw,3.9rem)] leading-[1.03] text-[#f4f5f7] [text-wrap:balance] max-w-[18ch]">
                        {profile.headline}
                      </h1>
                      {profile.heroDescription.trim() && (
                        <p className="mt-6 text-base sm:text-lg text-[#a8adb6] leading-relaxed max-w-[54ch] whitespace-pre-line">
                          {profile.heroDescription}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => navigateWithTiles('collection')}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] font-jetbrains font-bold text-xs sm:text-sm text-[#f4f5f7] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Explore websites
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateWithTiles('about')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#05060a] hover:bg-[#14171c] border border-[#262a32] hover:border-[#6a707b] font-jetbrains text-xs sm:text-sm text-[#f4f5f7] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        About the studio
                      </button>
                    </div>
                  </div>

                  {/* Right: Signature Samuel Robert Name Tag Panel */}
                  <div className="lg:col-span-5 flex">
                    <div className="relative w-full flex flex-col justify-between p-7 sm:p-9 rounded-xl bg-[#05060a] border border-[#262a32] overflow-hidden">
                      {/* Deep navy profile picture glow (#0a2559) */}
                      <div
                        className="pointer-events-none absolute -top-16 -right-12 w-72 h-72 rounded-full studio-profile-glow"
                        aria-hidden="true"
                      />

                      <div className="relative flex items-start justify-between gap-4">
                        <div className="relative shrink-0">
                          <div className="absolute -inset-3 rounded-full bg-[#0a2559]/70 blur-2xl" />
                          <img
                            src={LOGO_SRC}
                            alt={`${profile.fullName || 'Samuel Robert'} studio emblem`}
                            className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border border-[#262a32] shadow-[0_0_40px_rgba(10,37,89,0.85)]"
                          />
                          {/* Requested profile-picture dot in #5b8def */}
                          <span
                            className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#5b8def] border-2 border-[#05060a]"
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <div className="relative mt-8">
                        <p className="font-jetbrains text-xs text-[#a8adb6] mb-2">
                          <span className="text-[#5b8def] mr-1.5">//</span>
                          Web Designer &amp; Developer
                        </p>
                        <h2 className="font-archivo-wide text-2xl sm:text-[1.95rem] text-[#f4f5f7] leading-[1.08] tracking-[-0.01em] min-h-[1.2em]">
                          <TypedName
                            text={profile.fullName}
                            active={!showIntro || introFinishedOnce}
                          />
                        </h2>
                        {profile.introNote.trim() && (
                          <p className="font-jetbrains text-xs text-[#6a707b] mt-3">
                            {profile.introNote}
                          </p>
                        )}
                      </div>

                      {profile.socials.some((s) => s.handle.trim()) && (
                        <div className="relative mt-8 pt-5 border-t border-[#262a32] grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {profile.socials
                            .filter((s) => s.handle.trim())
                            .slice(0, 2)
                            .map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => handleCopyHandle(s.id, s.handle)}
                                className="flex items-center gap-3 text-left group cursor-pointer min-w-0"
                                title={`Copy ${s.platform} handle`}
                              >
                                <span className="w-8 h-8 rounded-md bg-[#14171c] border border-[#262a32] group-hover:border-[#5b8def]/60 flex items-center justify-center text-[#7ea2ea] group-hover:text-[#f4f5f7] transition-colors shrink-0">
                                  <SocialIcon platform={s.platform} className="w-4 h-4" />
                                </span>
                                <div className="min-w-0">
                                  <span className="block font-jetbrains text-[11px] text-[#6a707b]">
                                    {s.platform}
                                  </span>
                                  <span className="block font-jetbrains font-bold text-xs text-[#f4f5f7] group-hover:text-[#7ea2ea] transition-colors truncate mt-0.5">
                                    {copiedId === s.id ? 'Copied!' : s.handle}
                                  </span>
                                </div>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Full-Width Summary Strip (editable counts; empty ones stay hidden) */}
            {summaryStats.length > 0 && (
              <section className="bg-[#05060a] border-b border-[#262a32]">
                <div
                  className={`max-w-[1360px] mx-auto px-5 sm:px-8 py-6 grid gap-6 ${
                    summaryStats.length === 1
                      ? 'grid-cols-1'
                      : summaryStats.length === 2
                        ? 'grid-cols-2'
                        : 'grid-cols-2 md:grid-cols-3'
                  }`}
                >
                  {summaryStats.map((stat) => (
                    <div key={stat.label}>
                      <p className="font-archivo-wide text-2xl sm:text-3xl text-[#f4f5f7] tabular-nums">
                        {stat.value}
                      </p>
                      <p className="font-jetbrains text-xs text-[#a8adb6] mt-1">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Client Reviews Section on Homepage (shown only once reviews are added) */}
            {visibleReviews.length > 0 && (
              <section className="bg-[#05060a]">
                <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-16 sm:py-20">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
                    <div>
                      <p className="font-jetbrains text-xs text-[#7ea2ea] mb-3">
                        // Client reviews
                      </p>
                      <h2 className="font-archivo-wide text-2xl sm:text-4xl text-[#f4f5f7] tracking-[-0.01em]">
                        What businesses say.
                      </h2>
                    </div>
                    <p className="font-jetbrains text-xs text-[#6a707b] tabular-nums">
                      {visibleReviews.length}{' '}
                      {visibleReviews.length === 1 ? 'review' : 'reviews'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {visibleReviews.map((review) => (
                      <ReviewCard key={review.id} review={review} />
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        )}

        {/* COLLECTION PAGE */}
        {currentPage === 'collection' && (
          <section className="flex-1 max-w-[1360px] w-full mx-auto px-5 sm:px-8 py-14 sm:py-20">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="font-jetbrains text-xs text-[#7ea2ea] mb-3">
                  // Selected work
                </p>
                <h1 className="font-archivo-wide text-3xl sm:text-5xl text-[#f4f5f7] tracking-[-0.01em]">
                  Hosted Websites
                </h1>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#6a707b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search websites"
                    className="w-full sm:w-56 pl-9 pr-3.5 py-2 rounded-md bg-[#14171c] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-xs text-[#f4f5f7] outline-none"
                  />
                </div>

                {/* View Mode Switcher */}
                <div className="inline-flex items-center gap-1 p-1 rounded-md bg-[#14171c] border border-[#262a32] self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Grid view"
                    className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-[#262a32] text-[#f4f5f7]'
                        : 'text-[#6a707b] hover:text-[#f4f5f7]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-label="List view"
                    className={`p-1.5 rounded-sm transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-[#262a32] text-[#f4f5f7]'
                        : 'text-[#6a707b] hover:text-[#f4f5f7]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Filter Tabs */}
            <div
              className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-8 border-b border-[#262a32]"
              role="tablist"
              aria-label="Filter websites by category"
            >
              {CATEGORIES.map((category) => {
                const active = activeCategory === category;
                const count =
                  category === 'All'
                    ? publicSites.length
                    : publicSites.filter((s) => s.category === category).length;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveCategory(category)}
                    className={`px-3.5 py-2 rounded-md font-jetbrains text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#1b4aa8] text-[#f4f5f7] font-bold'
                        : 'text-[#a8adb6] hover:text-[#f4f5f7] hover:bg-[#14171c]'
                    }`}
                  >
                    {category}
                    <span
                      className={`ml-1.5 tabular-nums ${
                        active ? 'text-[#d8e5ff]' : 'text-[#6a707b]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Empty State */}
            {filteredPublicSites.length === 0 ? (
              <div className="py-20 px-6 text-center rounded-xl bg-[#0c0e12] border border-[#262a32]">
                <p className="font-archivo-wide text-xl text-[#f4f5f7]">
                  {publicSites.length === 0
                    ? 'No websites yet'
                    : 'No matching websites'}
                </p>
                {publicSites.length > 0 && (
                  <>
                    <p className="font-jetbrains text-xs text-[#a8adb6] mt-2">
                      Try clearing your filter to browse the full collection.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCategory('All');
                        setSearchQuery('');
                      }}
                      className="mt-5 px-4 py-2 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] font-jetbrains text-xs text-[#f4f5f7] transition-colors cursor-pointer"
                    >
                      Reset filters
                    </button>
                  </>
                )}
              </div>
            ) : viewMode === 'grid' ? (
              /* Bento Showcase Grid driven by CardAppearance */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6">
                {filteredPublicSites.map((site, index) => {
                  const customWide = site.appearance?.layoutSize === 'wide';
                  const isBentoLead =
                    !site.appearance &&
                    activeCategory === 'All' &&
                    !searchQuery.trim() &&
                    index === 0;
                  const isBentoSecond =
                    !site.appearance &&
                    activeCategory === 'All' &&
                    !searchQuery.trim() &&
                    index === 1;

                  const colSpan =
                    customWide || isBentoLead
                      ? 'md:col-span-2 lg:col-span-7'
                      : isBentoSecond
                        ? 'md:col-span-2 lg:col-span-5'
                        : 'lg:col-span-6';

                  const overrideAspect = site.appearance
                    ? undefined
                    : isBentoSecond
                      ? 'aspect-[16/10] lg:aspect-[5/4]'
                      : 'aspect-[16/10]';

                  return (
                    <WebsiteCard
                      key={site.id}
                      site={site}
                      className={colSpan}
                      overrideAspect={overrideAspect}
                      onClick={() => setPreviewSiteId(site.id)}
                    />
                  );
                })}
              </div>
            ) : (
              /* Editorial Index List View */
              <div className="border-t border-[#262a32]">
                {filteredPublicSites.map((site, idx) => (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => setPreviewSiteId(site.id)}
                    className="w-full py-5 px-2 grid grid-cols-1 md:grid-cols-[64px_1.5fr_1fr_1fr_auto] gap-3 md:gap-6 items-center text-left border-b border-[#262a32] hover:bg-[#0c0e12] transition-colors group cursor-pointer"
                  >
                    <span className="hidden md:inline font-jetbrains text-xs text-[#6a707b] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-archivo-wide text-lg text-[#f4f5f7] group-hover:text-[#7ea2ea] transition-colors truncate">
                        {site.title}
                      </h3>
                      <p className="font-jetbrains text-xs text-[#6a707b] truncate mt-0.5 md:hidden">
                        {site.category} · {site.year} · {site.client}
                      </p>
                    </div>
                    <span className="hidden md:inline font-jetbrains text-xs text-[#a8adb6]">
                      {site.category}
                    </span>
                    <span className="hidden md:inline font-jetbrains text-xs text-[#6a707b] truncate">
                      {site.client}
                    </span>
                    <div className="flex items-center gap-4 shrink-0">
                      <span className="hidden md:inline font-jetbrains text-xs text-[#a8adb6] tabular-nums">
                        {site.year}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#6a707b] group-hover:text-[#7ea2ea] transition-colors" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ABOUT PAGE */}
        {currentPage === 'about' && (
          <AboutSection
            profile={profile}
            onStartProject={() => navigateWithTiles('socials')}
          />
        )}

        {/* SOCIALS & CONTACT PAGE */}
        {currentPage === 'socials' && (
          <section className="flex-1 bg-[#0c0e12] border-b border-[#262a32] studio-grid-bg flex items-center">
            <div className="max-w-[1160px] w-full mx-auto px-5 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
              <div className="lg:col-span-5">
                <p className="font-jetbrains text-xs text-[#7ea2ea] mb-3">
                  // Socials &amp; contact
                </p>
                <h1 className="font-archivo-wide text-3xl sm:text-5xl text-[#f4f5f7] leading-[1.05] tracking-[-0.015em]">
                  Get in touch directly.
                </h1>
                <p className="mt-5 text-base text-[#a8adb6] leading-relaxed max-w-[44ch]">
                  Reach out on Instagram, Facebook, or email to discuss a website
                  for your business.
                </p>
                {(profile.location.trim() || profile.foundedYear.trim()) && (
                  <p className="mt-6 font-jetbrains text-xs text-[#6a707b]">
                    {[
                      profile.location.trim(),
                      profile.foundedYear.trim()
                        ? `Founded ${profile.foundedYear.trim()}`
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div className="lg:col-span-7 border-t border-[#262a32]">
                {(() => {
                  const activeSocials = profile.socials.filter(
                    (s) => s.handle.trim() || s.url.trim(),
                  );
                  if (activeSocials.length === 0) {
                    return (
                      <div className="py-12 border-b border-[#262a32]">
                        <p className="font-jetbrains text-xs text-[#6a707b]">
                          No contact links added yet.
                        </p>
                      </div>
                    );
                  }
                  return activeSocials.map((social) => {
                    const safeUrl = isSafeHref(social.url) ? social.url : undefined;
                    return (
                      <div
                        key={social.id}
                        className="py-5 border-b border-[#262a32] flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <span className="w-11 h-11 rounded-lg bg-[#05060a] border border-[#262a32] flex items-center justify-center text-[#7ea2ea] shrink-0">
                            <SocialIcon platform={social.platform} className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-jetbrains text-xs text-[#6a707b]">
                              {social.platform}
                            </p>
                            {social.handle.trim() && (
                              <p className="font-jetbrains font-bold text-sm sm:text-base text-[#f4f5f7] mt-0.5 truncate">
                                {social.handle}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {social.handle.trim() && (
                            <button
                              type="button"
                              onClick={() => handleCopyHandle(social.id, social.handle)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#05060a] hover:bg-[#262a32] border border-[#262a32] font-jetbrains text-xs text-[#a8adb6] hover:text-[#f4f5f7] transition-colors cursor-pointer"
                              aria-label={`Copy ${social.platform} handle`}
                            >
                              {copiedId === social.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#5b8def]" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  Copy
                                </>
                              )}
                            </button>
                          )}
                          {safeUrl && (
                            <a
                              href={safeUrl}
                              target={safeUrl.startsWith('mailto:') ? undefined : '_blank'}
                              rel={
                                safeUrl.startsWith('mailto:')
                                  ? undefined
                                  : 'noopener noreferrer'
                              }
                              className="p-2 rounded-md bg-[#05060a] hover:bg-[#1b4aa8] border border-[#262a32] text-[#a8adb6] hover:text-[#f4f5f7] transition-colors"
                              aria-label={`Visit ${social.platform}`}
                            >
                              <ArrowUpRight className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Quiet Studio Footer (NO Portal link!) */}
      <footer className="bg-[#05060a] border-t border-[#262a32]">
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <button
            type="button"
            onClick={handleLogoClick}
            className="flex items-center gap-3 cursor-pointer text-left"
          >
            <img
              src={LOGO_SRC}
              alt="Samuel Studios logo"
              className="w-8 h-8 rounded-full object-cover border border-[#262a32]"
            />
            <div>
              <p className="font-archivo-wide text-sm text-[#f4f5f7]">
                {profile.wordmark}
              </p>
              <p className="font-jetbrains text-[11px] text-[#6a707b]">
                © {new Date().getFullYear()} {profile.tagline}
              </p>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-6 font-jetbrains text-xs text-[#a8adb6]">
            <button
              type="button"
              onClick={() => navigateWithTiles('collection')}
              className="hover:text-[#f4f5f7] transition-colors cursor-pointer"
            >
              Collection
            </button>
            <button
              type="button"
              onClick={() => navigateWithTiles('about')}
              className="hover:text-[#f4f5f7] transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => navigateWithTiles('socials')}
              className="hover:text-[#f4f5f7] transition-colors cursor-pointer"
            >
              Socials
            </button>
          </div>
        </div>
      </footer>

      {/* View-Only Live Website Preview Modal */}
      <PreviewModal
        site={previewSite}
        onClose={() => setPreviewSiteId(null)}
        onPrev={handlePrevPreview}
        onNext={handleNextPreview}
        hasMultiple={filteredPublicSites.length > 1}
      />

      {/* Staggered Vertical Tiling-Up Transition (swaps dedicated pages) */}
      <TileTransition
        active={tileActive}
        transitionKey={tileKey}
        onCovered={handleTileCovered}
        onDone={handleTileDone}
      />

      {/* Subtle Toast Confirmation */}
      {toast && (
        <div
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-md bg-[#14171c] border border-[#5b8def]/60 font-jetbrains text-xs text-[#f4f5f7] shadow-xl whitespace-nowrap"
          role="status"
          aria-live="polite"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
