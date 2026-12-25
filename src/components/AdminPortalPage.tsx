import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  LayoutTemplate,
  Lock,
  LockOpen,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  Smartphone,
  Star,
  Tablet,
  Trash2,
  User,
} from 'lucide-react';
import {
  CardAppearance,
  CardAspectRatio,
  CardLayoutSize,
  CardPreviewMode,
  CardSurfaceStyle,
  ClientReview,
  DEFAULT_CARD_APPEARANCE,
  HostedSite,
  SiteCategory,
  StudioProfile,
} from '../types/studio';
import { hasInvalidSupabaseUrl } from '../lib/supabase';
import { AdminProfileTab } from './AdminProfileTab';
import { AdminReviewsTab } from './AdminReviewsTab';
import { isSafeHref } from './SocialIcon';
import { WebsiteCard } from './WebsiteCard';

const LOGO_SRC = '/assets/aistudio/samuel-studios-profile-picture_a9a85e8f.png';

const CATEGORIES: Exclude<SiteCategory, 'All'>[] = [
  'Product',
  'Editorial',
  'E-Commerce',
  'Architecture',
  'Interactive',
];

const QUICK_ACCENTS = [
  '#1b4aa8',
  '#5b8def',
  '#0a2559',
  '#10b981',
  '#d97706',
  '#dc2626',
  '#f4f5f7',
];

async function hashSessionPassword(value: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return value;
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'untitled-site'
  );
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

interface AdminPortalPageProps {
  isSupabaseMode: boolean;
  adminEmail: string | null;
  authLoading?: boolean;
  passwordRecovery?: boolean;
  unlocked: boolean;
  hasSessionPassword: boolean;
  sessionPasswordHash: string | null;
  onSupabaseSignIn: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onSupabaseResetPassword: (
    email: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onSupabaseUpdatePassword: (
    newPassword: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onCancelPasswordRecovery: () => void | Promise<void>;
  onSetSessionUnlock: (hash: string) => void;
  onUnlock: () => void;
  onLock: () => void;
  onClearSessionPassword: () => void;
  onBackToSite: () => void;
  allSites: HostedSite[];
  onSaveSite: (site: HostedSite) => void | Promise<void>;
  onToggleVisibility: (siteId: string) => void | Promise<void>;
  onDeleteSite: (siteId: string) => void | Promise<void>;
  profile: StudioProfile;
  onSaveProfile: (
    next: StudioProfile,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
  reviews: ClientReview[];
  onSaveReview: (review: ClientReview) => void | Promise<void>;
  onToggleReviewHidden: (id: string) => void | Promise<void>;
  onDeleteReview: (id: string) => void | Promise<void>;
}

type AdminTab = 'designer' | 'manage' | 'reviews' | 'profile';
type PreviewPane = 'card' | 'live';
type ViewportSize = 'desktop' | 'tablet' | 'mobile';

export function AdminPortalPage({
  isSupabaseMode,
  adminEmail,
  authLoading = false,
  passwordRecovery = false,
  unlocked,
  hasSessionPassword,
  sessionPasswordHash,
  onSupabaseSignIn,
  onSupabaseResetPassword,
  onSupabaseUpdatePassword,
  onCancelPasswordRecovery,
  onSetSessionUnlock,
  onUnlock,
  onLock,
  onClearSessionPassword,
  onBackToSite,
  allSites,
  onSaveSite,
  onToggleVisibility,
  onDeleteSite,
  profile,
  onSaveProfile,
  reviews,
  onSaveReview,
  onToggleReviewHidden,
  onDeleteReview,
}: AdminPortalPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'forgot'>('login');
  const [authError, setAuthError] = useState('');
  const [authNotice, setAuthNotice] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [adminTab, setAdminTab] = useState<AdminTab>('designer');
  const [previewPane, setPreviewPane] = useState<PreviewPane>('card');
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [iframeRefreshKey, setIframeRefreshKey] = useState(0);

  // Designer form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingExistingHtml, setEditingExistingHtml] = useState<
    string | undefined
  >(undefined);
  const [urlInput, setUrlInput] = useState('');
  const [loadedUrl, setLoadedUrl] = useState('');
  const [title, setTitle] = useState('');
  const [client, setClient] = useState('');
  const [category, setCategory] =
    useState<Exclude<SiteCategory, 'All'>>('Product');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [summary, setSummary] = useState('');
  const [role, setRole] = useState('');
  const [accentColor, setAccentColor] = useState('#1b4aa8');
  const [paletteText, setPaletteText] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [appearance, setAppearance] = useState<CardAppearance>(
    DEFAULT_CARD_APPEARANCE
  );
  const [formError, setFormError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setEditingExistingHtml(undefined);
    setUrlInput('');
    setLoadedUrl('');
    setTitle('');
    setClient('');
    setCategory('Product');
    setYear(String(new Date().getFullYear()));
    setSummary('');
    setRole('');
    setAccentColor('#1b4aa8');
    setPaletteText('');
    setIsPrivate(false);
    setAppearance(DEFAULT_CARD_APPEARANCE);
    setFormError('');
  };

  const loadSiteIntoDesigner = (site: HostedSite) => {
    setEditingId(site.id);
    setEditingExistingHtml(site.hostingMode === 'html' ? site.htmlContent : undefined);
    setUrlInput(site.externalUrl || '');
    setLoadedUrl(site.externalUrl || '');
    setTitle(site.title);
    setClient(site.client);
    setCategory(site.category);
    setYear(site.year);
    setSummary(site.summary);
    setRole(site.role);
    setAccentColor(site.accentColor);
    setPaletteText(site.palette.join(', '));
    setIsPrivate(Boolean(site.isPrivate));
    setAppearance({ ...DEFAULT_CARD_APPEARANCE, ...(site.appearance || {}) });
    setFormError('');
    setAdminTab('designer');
    setPreviewPane('card');
  };

  const parsedPalette = useMemo(() => {
    const items = paletteText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s));
    return items.length > 0 ? items.slice(0, 5) : [accentColor, '#0c0e12', '#f4f5f7'];
  }, [paletteText, accentColor]);

  const draftSite: HostedSite = useMemo(() => {
    const normalized = loadedUrl || normalizeUrl(urlInput);
    const hasUrl = Boolean(normalized) && isSafeHref(normalized);
    const useHtml = Boolean(editingExistingHtml) && !urlInput.trim();
    return {
      id: editingId || 'draft-preview',
      title: title.trim(),
      slug: slugify(title),
      category,
      year: year.trim() || String(new Date().getFullYear()),
      client: client.trim(),
      summary: summary.trim(),
      role: role.trim(),
      stack: useHtml ? 'Hosted Website' : 'Live Website',
      accentColor,
      palette: parsedPalette,
      hostingMode: useHtml ? 'html' : 'url',
      htmlContent: useHtml ? editingExistingHtml : undefined,
      externalUrl: hasUrl ? normalized : undefined,
      isCustom: true,
      isPrivate,
      appearance,
      createdAt: Date.now(),
    };
  }, [
    editingId,
    editingExistingHtml,
    urlInput,
    loadedUrl,
    title,
    client,
    category,
    year,
    summary,
    role,
    accentColor,
    parsedPalette,
    isPrivate,
    appearance,
  ]);

  const handleForgotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    const targetEmail = email.trim();
    if (!targetEmail) {
      setAuthError('Enter your admin email first.');
      return;
    }
    setSigningIn(true);
    const res = await onSupabaseResetPassword(targetEmail);
    setSigningIn(false);
    if (!res.ok) {
      setAuthError(res.error || 'Could not send reset email.');
      return;
    }
    setAuthNotice(
      'Reset link sent. Check your inbox and open the link to set a new password.'
    );
  };

  const handleUpdatePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');
    if (newPassword.length < 6) {
      setAuthError('Choose a password with at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setSigningIn(true);
    const res = await onSupabaseUpdatePassword(newPassword);
    setSigningIn(false);
    if (!res.ok) {
      setAuthError(res.error || 'Could not update password.');
      return;
    }
    setNewPassword('');
    setConfirmPassword('');
    setAuthMode('login');
  };

  const handleUnlockSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthNotice('');

    if (isSupabaseMode) {
      if (!email.trim() || !password) {
        setAuthError('Enter your admin email and password.');
        return;
      }
      setSigningIn(true);
      const res = await onSupabaseSignIn(email.trim(), password);
      setSigningIn(false);
      if (!res.ok) {
        setAuthError(res.error || 'Could not sign in.');
        return;
      }
      setPassword('');
      return;
    }

    if (password.length < 4) {
      setAuthError('Enter at least 4 characters.');
      return;
    }

    const digest = await hashSessionPassword(password);

    if (!hasSessionPassword) {
      onSetSessionUnlock(digest);
      setPassword('');
      return;
    }

    if (digest === sessionPasswordHash) {
      onUnlock();
      setPassword('');
    } else {
      setAuthError('Incorrect password for this session.');
    }
  };

  const handleLoadLink = () => {
    setFormError('');
    const nextUrl = normalizeUrl(urlInput);
    if (!nextUrl || !isSafeHref(nextUrl)) {
      setFormError('Enter a valid website link.');
      return;
    }
    setUrlInput(nextUrl);
    setLoadedUrl(nextUrl);
    setIframeRefreshKey((k) => k + 1);
    if (!title.trim()) {
      try {
        const host = new URL(nextUrl).hostname.replace(/^www\./, '');
        const guessed = host.split('.')[0].replace(/[-_]+/g, ' ');
        setTitle(guessed.charAt(0).toUpperCase() + guessed.slice(1));
      } catch {
        // leave empty
      }
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title.trim()) {
      setFormError('Please enter a website title.');
      return;
    }

    const normalized = normalizeUrl(urlInput);
    const keepingHtml = Boolean(editingExistingHtml) && !urlInput.trim();

    if (!keepingHtml && (!normalized || !isSafeHref(normalized))) {
      setFormError('Paste a valid website link (https://...) before saving.');
      return;
    }

    const finalSite: HostedSite = {
      ...draftSite,
      id: editingId || `link-${Date.now()}`,
      externalUrl: keepingHtml ? undefined : normalized,
      hostingMode: keepingHtml ? 'html' : 'url',
      htmlContent: keepingHtml ? editingExistingHtml : undefined,
      isCustom: true,
      createdAt: editingId
        ? allSites.find((s) => s.id === editingId)?.createdAt || Date.now()
        : Date.now(),
    };

    onSaveSite(finalSite);
    resetForm();
    setAdminTab('manage');
  };

  const safeDraftUrl =
    draftSite.externalUrl && isSafeHref(draftSite.externalUrl)
      ? draftSite.externalUrl
      : null;

  /* ---------- LOCKED / PASSWORD / RECOVERY SCREEN (/admin) ---------- */
  if (!unlocked || passwordRecovery) {
    return (
      <div className="min-h-screen bg-[#05060a] text-[#f4f5f7] studio-grid-bg flex flex-col">
        <main className="flex-1 flex items-center justify-center p-5">
          <div className="relative w-full max-w-md rounded-2xl bg-[#0c0e12] border border-[#262a32] overflow-hidden shadow-2xl">
            <div
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full studio-profile-glow"
              aria-hidden="true"
            />

            <div className="relative p-8 sm:p-9">
              <div className="flex flex-col items-center text-center">
                <div className="relative">
                  <div
                    className="absolute -inset-2.5 rounded-full bg-[#0a2559]/75 blur-xl"
                    aria-hidden="true"
                  />
                  <img
                    src={LOGO_SRC}
                    alt={`${profile.fullName || 'Samuel Robert'} logo`}
                    className="relative w-20 h-20 rounded-full object-cover border border-[#262a32] shadow-[0_0_32px_rgba(10,37,89,0.85)]"
                  />
                </div>
                <h1 className="mt-5 font-archivo-wide text-2xl text-[#f4f5f7]">
                  Admin Portal
                </h1>
                <p className="mt-1.5 font-jetbrains text-xs text-[#7ea2ea]">
                  // {profile.fullName || 'Samuel Robert'}
                </p>
              </div>

              {isSupabaseMode && passwordRecovery ? (
                <form
                  onSubmit={handleUpdatePasswordSubmit}
                  className="mt-8 space-y-4"
                >
                  <p className="font-jetbrains text-xs text-[#a8adb6]">
                    Enter a new password for your admin account.
                  </p>

                  <label className="block space-y-1.5">
                    <span className="font-jetbrains text-xs text-[#a8adb6]">
                      New password
                    </span>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#6a707b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        autoFocus
                        autoComplete="new-password"
                        placeholder="At least 6 characters"
                        className="w-full pl-10 pr-10 py-2.5 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] placeholder:text-[#6a707b] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6a707b] hover:text-[#f4f5f7] cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="font-jetbrains text-xs text-[#a8adb6]">
                      Confirm password
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (authError) setAuthError('');
                      }}
                      autoComplete="new-password"
                      placeholder="Re-enter new password"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] placeholder:text-[#6a707b] outline-none"
                    />
                  </label>

                  {authError && (
                    <p className="font-jetbrains text-xs text-red-400" role="alert">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] disabled:opacity-60 font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors cursor-pointer"
                  >
                    <LockOpen className="w-3.5 h-3.5" />
                    {signingIn ? 'Updating...' : 'Save new password'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      void onCancelPasswordRecovery();
                    }}
                    className="w-full font-jetbrains text-[11px] text-[#7ea2ea] hover:text-[#f4f5f7] cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              ) : isSupabaseMode && authMode === 'forgot' ? (
                <form onSubmit={handleForgotSubmit} className="mt-8 space-y-4">
                  <p className="font-jetbrains text-xs text-[#a8adb6]">
                    Enter your admin email and we&apos;ll send you a link to reset
                    your password.
                  </p>

                  <label className="block space-y-1.5">
                    <span className="font-jetbrains text-xs text-[#a8adb6]">
                      Email
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (authError) setAuthError('');
                        if (authNotice) setAuthNotice('');
                      }}
                      autoFocus
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] placeholder:text-[#6a707b] outline-none"
                    />
                  </label>

                  {authError && (
                    <p className="font-jetbrains text-xs text-red-400" role="alert">
                      {authError}
                    </p>
                  )}

                  {authNotice && (
                    <p className="font-jetbrains text-xs text-[#7ea2ea]" role="status">
                      {authNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={signingIn}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] disabled:opacity-60 font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors cursor-pointer"
                  >
                    {signingIn ? 'Sending...' : 'Send reset link'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthNotice('');
                      setAuthMode('login');
                    }}
                    className="w-full font-jetbrains text-[11px] text-[#7ea2ea] hover:text-[#f4f5f7] cursor-pointer"
                  >
                    Back to log in
                  </button>
                </form>
              ) : (
                <form onSubmit={handleUnlockSubmit} className="mt-8 space-y-4">
                  {isSupabaseMode && (
                    <label className="block space-y-1.5">
                      <span className="font-jetbrains text-xs text-[#a8adb6]">
                        Email
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        autoFocus
                        autoComplete="email"
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] placeholder:text-[#6a707b] outline-none"
                      />
                    </label>
                  )}

                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-jetbrains text-xs text-[#a8adb6]">
                        Password
                      </span>
                      {isSupabaseMode && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthError('');
                            setAuthNotice('');
                            setAuthMode('forgot');
                          }}
                          className="font-jetbrains text-[11px] text-[#7ea2ea] hover:text-[#f4f5f7] cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#6a707b] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        autoFocus={!isSupabaseMode}
                        autoComplete="current-password"
                        placeholder="Enter password"
                        className="w-full pl-10 pr-10 py-2.5 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] placeholder:text-[#6a707b] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6a707b] hover:text-[#f4f5f7] cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </label>

                  {authError && (
                    <p className="font-jetbrains text-xs text-red-400" role="alert">
                      {authError}
                    </p>
                  )}

                  {authNotice && (
                    <p className="font-jetbrains text-xs text-[#7ea2ea]" role="status">
                      {authNotice}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={signingIn || authLoading}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] disabled:opacity-60 font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors cursor-pointer"
                  >
                    <LockOpen className="w-3.5 h-3.5" />
                    {signingIn ? 'Signing in...' : authLoading ? 'Checking...' : 'Log in'}
                  </button>
                </form>
              )}

              {!isSupabaseMode && hasSessionPassword && (
                <div className="mt-5 pt-4 border-t border-[#262a32] flex justify-center">
                  <button
                    type="button"
                    onClick={onClearSessionPassword}
                    className="font-jetbrains text-[11px] text-[#7ea2ea] hover:text-[#f4f5f7] cursor-pointer"
                  >
                    Reset password
                  </button>
                </div>
              )}

              <div className="mt-5 pt-4 border-t border-[#262a32] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={onBackToSite}
                  className="font-jetbrains text-[11px] text-[#a8adb6] hover:text-[#f4f5f7] cursor-pointer"
                >
                  ← Back to site
                </button>
                <span className="font-jetbrains text-[11px] text-[#6a707b]">
                  {isSupabaseMode ? 'Supabase Auth' : 'Local browser mode'}
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  /* ---------- UNLOCKED FULL-PAGE /admin STUDIO ---------- */
  const privateCount = allSites.filter((s) => s.isPrivate).length;
  const publicCount = allSites.length - privateCount;

  return (
    <div className="min-h-screen bg-[#05060a] text-[#f4f5f7] flex flex-col">
      {/* Admin Header */}
      <header className="sticky top-0 z-30 bg-[#0c0e12]/95 backdrop-blur-md border-b border-[#262a32]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={LOGO_SRC}
              alt={`${profile.fullName || 'Samuel Robert'} logo`}
              className="w-8 h-8 rounded-full object-cover border border-[#262a32] shrink-0"
            />
            <div className="min-w-0">
              <p className="font-archivo-wide text-sm text-[#f4f5f7] truncate">
                {profile.fullName || 'Samuel Robert'}
              </p>
              <p className="font-jetbrains text-[11px] text-[#6a707b] hidden sm:block">
                Admin Portal{adminEmail ? ` · ${adminEmail}` : ''} · {publicCount} public · {privateCount} private
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setAdminTab('profile')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#05060a] hover:bg-[#14171c] border border-[#262a32] font-jetbrains text-xs text-[#a8adb6] hover:text-[#f4f5f7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Profile</span>
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#05060a] hover:bg-[#14171c] border border-[#262a32] font-jetbrains text-xs text-[#a8adb6] hover:text-[#f4f5f7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">View Site</span>
            </button>
            <button
              type="button"
              onClick={onLock}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5" />
              {isSupabaseMode ? 'Sign out' : 'Lock'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-5 sm:px-8 py-8">
        {/* Section Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0c0e12] border border-[#262a32]">
            <button
              type="button"
              onClick={() => setAdminTab('designer')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md font-jetbrains text-xs transition-colors cursor-pointer ${
                adminTab === 'designer'
                  ? 'bg-[#1b4aa8] text-[#f4f5f7] font-bold'
                  : 'text-[#a8adb6] hover:text-[#f4f5f7]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              {editingId ? 'Edit Website' : 'Add by Link & Design'}
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('manage')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md font-jetbrains text-xs transition-colors cursor-pointer ${
                adminTab === 'manage'
                  ? 'bg-[#1b4aa8] text-[#f4f5f7] font-bold'
                  : 'text-[#a8adb6] hover:text-[#f4f5f7]'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              All Websites ({allSites.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('reviews')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md font-jetbrains text-xs transition-colors cursor-pointer ${
                adminTab === 'reviews'
                  ? 'bg-[#1b4aa8] text-[#f4f5f7] font-bold'
                  : 'text-[#a8adb6] hover:text-[#f4f5f7]'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              Reviews ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setAdminTab('profile')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-md font-jetbrains text-xs transition-colors cursor-pointer ${
                adminTab === 'profile'
                  ? 'bg-[#1b4aa8] text-[#f4f5f7] font-bold'
                  : 'text-[#a8adb6] hover:text-[#f4f5f7]'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Studio &amp; Profile
            </button>
          </div>

          {editingId && adminTab === 'designer' && (
            <button
              type="button"
              onClick={resetForm}
              className="font-jetbrains text-xs text-[#7ea2ea] hover:text-[#f4f5f7] cursor-pointer"
            >
              Start a new website instead
            </button>
          )}
        </div>

        {!isSupabaseMode && (
          <div className="mb-6 px-4 py-3 rounded-lg bg-[#0c0e12] border border-[#262a32] font-jetbrains text-xs text-[#a8adb6]">
            {hasInvalidSupabaseUrl ? (
              <>
                <span className="text-[#f4f5f7]">VITE_SUPABASE_URL</span> is not
                a valid HTTP/HTTPS URL (expected{' '}
                <span className="text-[#f4f5f7]">
                  https://your-project-ref.supabase.co
                </span>
                ). Running in local browser mode until it is updated.
              </>
            ) : (
              <>
                Changes are currently saved in this browser only. Add{' '}
                <span className="text-[#f4f5f7]">VITE_SUPABASE_URL</span> and{' '}
                <span className="text-[#f4f5f7]">VITE_SUPABASE_ANON_KEY</span>{' '}
                (and run <span className="text-[#f4f5f7]">supabase/schema.sql</span>)
                so edits publish live for every visitor.
              </>
            )}
          </div>
        )}

        {adminTab === 'profile' ? (
          <AdminProfileTab
            profile={profile}
            isSupabaseMode={isSupabaseMode}
            onSaveProfile={onSaveProfile}
          />
        ) : adminTab === 'reviews' ? (
          <AdminReviewsTab
            reviews={reviews}
            onSaveReview={onSaveReview}
            onToggleHidden={onToggleReviewHidden}
            onDeleteReview={onDeleteReview}
          />
        ) : adminTab === 'designer' ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* LEFT: Link Loader & Card Appearance Designer */}
            <form
              onSubmit={handleSave}
              className="xl:col-span-5 rounded-xl bg-[#0c0e12] border border-[#262a32] p-6 space-y-6"
            >
              <div>
                <p className="font-jetbrains text-xs text-[#7ea2ea] mb-2">
                  // 01. Load website by link
                </p>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Globe className="w-3.5 h-3.5 text-[#6a707b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      aria-label="Website link"
                      className="w-full pl-9 pr-3 py-2.5 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-xs text-[#f4f5f7] outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadLink}
                    className="px-4 py-2.5 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] font-jetbrains text-xs font-bold text-[#f4f5f7] transition-colors shrink-0 cursor-pointer"
                  >
                    Load
                  </button>
                </div>
                {editingExistingHtml && !urlInput.trim() && (
                  <p className="mt-2 font-jetbrains text-[11px] text-[#6a707b]">
                    Currently using this project’s built-in preview. Paste a link above to replace it with a live URL.
                  </p>
                )}
              </div>

              {/* Project Details */}
              <div className="space-y-4 pt-5 border-t border-[#262a32]">
                <p className="font-jetbrains text-xs text-[#7ea2ea]">
                  // 02. Details
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label className="block space-y-1.5">
                    <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                      Title *
                    </span>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                      Client / Industry
                    </span>
                    <input
                      type="text"
                      value={client}
                      onChange={(e) => setClient(e.target.value)}
                      className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <label className="block space-y-1.5">
                    <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                      Category
                    </span>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as Exclude<SiteCategory, 'All'>)
                      }
                      className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                      Year
                    </span>
                    <input
                      type="text"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] outline-none tabular-nums"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                    Short description
                  </span>
                  <textarea
                    rows={2}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none resize-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                    Card footer label
                  </span>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-xs text-[#f4f5f7] outline-none"
                  />
                </label>
              </div>

              {/* Appearance Designer */}
              <div className="space-y-4 pt-5 border-t border-[#262a32]">
                <p className="font-jetbrains text-xs text-[#7ea2ea]">
                  // 03. Design how it appears
                </p>

                {/* Preview Style */}
                <div>
                  <span className="block font-jetbrains text-[11px] text-[#a8adb6] mb-2">
                    Thumbnail preview style
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'embed', label: 'Live Link Preview' },
                        { id: 'cover', label: 'Stylized Cover Card' },
                      ] as { id: CardPreviewMode; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            previewMode: opt.id,
                          }))
                        }
                        className={`py-2 px-3 rounded-md border font-jetbrains text-xs transition-colors cursor-pointer ${
                          appearance.previewMode === opt.id
                            ? 'bg-[#1b4aa8] border-[#1b4aa8] text-[#f4f5f7]'
                            : 'bg-[#05060a] border-[#262a32] text-[#a8adb6] hover:text-[#f4f5f7]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Card Surface Style */}
                <div>
                  <span className="block font-jetbrains text-[11px] text-[#a8adb6] mb-2">
                    Card frame style
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: 'dark', label: 'Dark Frame' },
                        { id: 'navy', label: 'Navy Glow' },
                        { id: 'minimal', label: 'Minimal' },
                      ] as { id: CardSurfaceStyle; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setAppearance((prev) => ({
                            ...prev,
                            surfaceStyle: opt.id,
                          }))
                        }
                        className={`py-2 px-2.5 rounded-md border font-jetbrains text-xs transition-colors cursor-pointer ${
                          appearance.surfaceStyle === opt.id
                            ? 'bg-[#1b4aa8] border-[#1b4aa8] text-[#f4f5f7]'
                            : 'bg-[#05060a] border-[#262a32] text-[#a8adb6] hover:text-[#f4f5f7]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Aspect Ratio & Card Width */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div>
                    <span className="block font-jetbrains text-[11px] text-[#a8adb6] mb-2">
                      Frame ratio
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['16/10', '4/3', '5/4'] as CardAspectRatio[]).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() =>
                            setAppearance((prev) => ({ ...prev, aspectRatio: r }))
                          }
                          className={`py-2 rounded-md border font-jetbrains text-[11px] cursor-pointer ${
                            appearance.aspectRatio === r
                              ? 'bg-[#262a32] border-[#5b8def] text-[#f4f5f7]'
                              : 'bg-[#05060a] border-[#262a32] text-[#a8adb6]'
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="block font-jetbrains text-[11px] text-[#a8adb6] mb-2">
                      Showcase width
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          { id: 'standard', label: 'Standard' },
                          { id: 'wide', label: 'Wide' },
                        ] as { id: CardLayoutSize; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setAppearance((prev) => ({
                              ...prev,
                              layoutSize: opt.id,
                            }))
                          }
                          className={`py-2 rounded-md border font-jetbrains text-[11px] cursor-pointer ${
                            appearance.layoutSize === opt.id
                              ? 'bg-[#262a32] border-[#5b8def] text-[#f4f5f7]'
                              : 'bg-[#05060a] border-[#262a32] text-[#a8adb6]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Accent color */}
                <div>
                  <span className="block font-jetbrains text-[11px] text-[#a8adb6] mb-2">
                    Accent color
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {QUICK_ACCENTS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setAccentColor(hex)}
                        aria-label={`Use accent ${hex}`}
                        className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform ${
                          accentColor.toLowerCase() === hex.toLowerCase()
                            ? 'border-white scale-110'
                            : 'border-[#262a32]'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={accentColor}
                      onChange={(e) => setAccentColor(e.target.value)}
                      className="w-8 h-8 rounded bg-transparent border-0 cursor-pointer"
                      aria-label="Custom accent color"
                    />
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="font-jetbrains text-[11px] text-[#a8adb6]">
                    Swatches (comma-separated hex)
                  </span>
                  <input
                    type="text"
                    value={paletteText}
                    onChange={(e) => setPaletteText(e.target.value)}
                    className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-xs text-[#f4f5f7] outline-none"
                  />
                </label>

                <div className="flex flex-wrap gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 font-jetbrains text-xs text-[#a8adb6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appearance.showClient}
                      onChange={(e) =>
                        setAppearance((prev) => ({
                          ...prev,
                          showClient: e.target.checked,
                        }))
                      }
                      className="accent-[#1b4aa8]"
                    />
                    Show client
                  </label>
                  <label className="inline-flex items-center gap-2 font-jetbrains text-xs text-[#a8adb6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={appearance.showPalette}
                      onChange={(e) =>
                        setAppearance((prev) => ({
                          ...prev,
                          showPalette: e.target.checked,
                        }))
                      }
                      className="accent-[#1b4aa8]"
                    />
                    Show palette dots
                  </label>
                  <label className="inline-flex items-center gap-2 font-jetbrains text-xs text-[#a8adb6] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPrivate}
                      onChange={(e) => setIsPrivate(e.target.checked)}
                      className="accent-[#1b4aa8]"
                    />
                    Keep private (portal only)
                  </label>
                </div>
              </div>

              {formError && (
                <p className="font-jetbrains text-xs text-red-400" role="alert">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Publish Website'}
              </button>
            </form>

            {/* RIGHT: Real-time Card & Live Website Preview */}
            <div className="xl:col-span-7 space-y-5 xl:sticky xl:top-24">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0c0e12] border border-[#262a32]">
                  <button
                    type="button"
                    onClick={() => setPreviewPane('card')}
                    className={`px-3.5 py-1.5 rounded-md font-jetbrains text-xs transition-colors cursor-pointer ${
                      previewPane === 'card'
                        ? 'bg-[#262a32] text-[#f4f5f7] font-bold'
                        : 'text-[#a8adb6] hover:text-[#f4f5f7]'
                    }`}
                  >
                    Card Appearance
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewPane('live')}
                    className={`px-3.5 py-1.5 rounded-md font-jetbrains text-xs transition-colors cursor-pointer ${
                      previewPane === 'live'
                        ? 'bg-[#262a32] text-[#f4f5f7] font-bold'
                        : 'text-[#a8adb6] hover:text-[#f4f5f7]'
                    }`}
                  >
                    Live Website Preview
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {previewPane === 'live' && (
                    <div className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-[#0c0e12] border border-[#262a32]">
                      {(
                        [
                          { id: 'desktop', icon: Monitor, label: 'Desktop' },
                          { id: 'tablet', icon: Tablet, label: 'Tablet' },
                          { id: 'mobile', icon: Smartphone, label: 'Mobile' },
                        ] as const
                      ).map(({ id, icon: Icon, label }) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setViewport(id)}
                          aria-label={label}
                          className={`p-1.5 rounded-sm cursor-pointer ${
                            viewport === id
                              ? 'bg-[#262a32] text-[#f4f5f7]'
                              : 'text-[#6a707b] hover:text-[#f4f5f7]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>
                  )}

                  {safeDraftUrl && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIframeRefreshKey((k) => k + 1)}
                        className="p-2 rounded-md bg-[#0c0e12] hover:bg-[#14171c] border border-[#262a32] text-[#a8adb6] hover:text-[#f4f5f7] cursor-pointer"
                        title="Reload preview"
                        aria-label="Reload preview"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={safeDraftUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#0c0e12] hover:bg-[#14171c] border border-[#262a32] font-jetbrains text-xs text-[#7ea2ea] hover:text-[#f4f5f7]"
                      >
                        Open
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </>
                  )}
                </div>
              </div>

              {previewPane === 'card' ? (
                <div className="rounded-xl bg-[#0c0e12] border border-[#262a32] p-6 sm:p-8 studio-grid-bg">
                  <p className="font-jetbrains text-[11px] text-[#6a707b] mb-4">
                    Live preview of how this card will look on your website
                  </p>
                  <div
                    className={
                      appearance.layoutSize === 'wide'
                        ? 'max-w-2xl mx-auto'
                        : 'max-w-md mx-auto'
                    }
                  >
                    <WebsiteCard site={draftSite} />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-[#0c0e12] border border-[#262a32] p-4 flex justify-center min-h-[540px]">
                  <div
                    className={`h-[520px] rounded-lg overflow-hidden border border-[#262a32] bg-white transition-all duration-300 ${
                      viewport === 'desktop'
                        ? 'w-full'
                        : viewport === 'tablet'
                          ? 'w-[768px] max-w-full'
                          : 'w-[390px] max-w-full'
                    }`}
                  >
                    {safeDraftUrl ? (
                      <iframe
                        key={`${safeDraftUrl}-${iframeRefreshKey}`}
                        title="Live link preview"
                        src={safeDraftUrl}
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                        className="w-full h-full border-0 bg-white"
                      />
                    ) : editingExistingHtml && !urlInput.trim() ? (
                      <iframe
                        key={`html-${editingId}-${iframeRefreshKey}`}
                        title="Live preview"
                        srcDoc={editingExistingHtml}
                        sandbox="allow-scripts"
                        className="w-full h-full border-0 bg-white"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#05060a] flex flex-col items-center justify-center p-8 text-center">
                        <Globe className="w-8 h-8 text-[#5b8def] mb-3" />
                        <p className="font-archivo-intro text-lg text-[#f4f5f7]">
                          Paste a website link and click Load
                        </p>
                        <p className="font-jetbrains text-xs text-[#6a707b] mt-2 max-w-sm">
                          Your site will load right here so you can preview it on
                          desktop, tablet, and mobile.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {safeDraftUrl && (
                <p className="font-jetbrains text-[11px] text-[#6a707b]">
                  Note: If an external host blocks iframe previews, switch Thumbnail
                  preview style to <strong className="text-[#a8adb6]">Stylized Cover Card</strong> so visitors still get a sharp clickable card.
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Manage All Websites Table */
          <div className="rounded-xl bg-[#0c0e12] border border-[#262a32] overflow-hidden">
            <div className="border-b border-[#262a32] px-6 py-4 flex items-center justify-between">
              <p className="font-jetbrains text-xs text-[#7ea2ea]">
                // Saved websites ({allSites.length})
              </p>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setAdminTab('designer');
                }}
                className="inline-flex items-center gap-1.5 font-jetbrains text-xs text-[#f4f5f7] hover:text-[#7ea2ea] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add new link
              </button>
            </div>

            <div>
              {allSites.length === 0 ? (
                <div className="px-6 py-12 text-center font-jetbrains text-xs text-[#6a707b]">
                  No websites added yet.
                </div>
              ) : (
                allSites.map((site) => {
                  const safeLink =
                    site.externalUrl && isSafeHref(site.externalUrl)
                      ? site.externalUrl
                      : null;
                return (
                  <div
                    key={site.id}
                    className="px-6 py-4 border-b last:border-b-0 border-[#262a32] flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#14171c]/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: site.accentColor }}
                          aria-hidden="true"
                        />
                        <h3 className="font-archivo-intro text-base text-[#f4f5f7]">
                          {site.title}
                        </h3>
                        <span className="font-jetbrains text-[11px] text-[#6a707b]">
                          · {site.category} · {site.year}
                        </span>
                      </div>
                      <p className="font-jetbrains text-xs text-[#a8adb6] mt-1 truncate max-w-xl">
                        {safeLink
                          ? safeLink
                          : site.isPrivate
                            ? 'Private — visible only in /admin'
                            : 'Public showcase'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => loadSiteIntoDesigner(site)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] font-jetbrains text-xs text-[#f4f5f7] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        Design
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleVisibility(site.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border font-jetbrains text-xs cursor-pointer ${
                          site.isPrivate
                            ? 'bg-[#0a2559]/50 border-[#5b8def]/50 text-[#7ea2ea]'
                            : 'bg-[#14171c] border-[#262a32] text-[#a8adb6] hover:text-[#f4f5f7]'
                        }`}
                      >
                        {site.isPrivate ? (
                          <>
                            <Lock className="w-3 h-3" />
                            Private
                          </>
                        ) : (
                          <>
                            <Eye className="w-3 h-3" />
                            Public
                          </>
                        )}
                      </button>

                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] text-[#a8adb6] hover:text-[#f4f5f7]"
                          title="Open link"
                          aria-label={`Open ${site.title}`}
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {site.isCustom && (
                        <button
                          type="button"
                          onClick={() => onDeleteSite(site.id)}
                          className="p-2 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] text-[#a8adb6] hover:text-red-400 cursor-pointer"
                          title="Delete"
                          aria-label={`Delete ${site.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
