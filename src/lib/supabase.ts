import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { DEFAULT_STUDIO_PROFILE } from '../data/showcaseSites';
import type {
  CardAppearance,
  ClientReview,
  HostedSite,
  HostingMode,
  SiteCategory,
  SocialLink,
  StudioProfile,
} from '../types/studio';

const rawUrl = import.meta.env.VITE_SUPABASE_URL;
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

function cleanEnvValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/^["']|["']$/g, '').trim();
}

function getValidSupabaseUrl(value: unknown): string {
  const cleaned = cleanEnvValue(value);
  if (!cleaned || cleaned.includes('YOUR_PROJECT_REF')) return '';

  const withProtocol = /^https?:\/\//i.test(cleaned)
    ? cleaned
    : /^[a-z0-9-]+\.supabase\.co(\/.*)?$/i.test(cleaned)
      ? `https://${cleaned}`
      : /^[a-z0-9]{15,32}$/i.test(cleaned)
        ? `https://${cleaned}.supabase.co`
        : cleaned;

  try {
    const parsed = new URL(withProtocol);
    if (
      (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
      parsed.hostname.includes('.')
    ) {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

const supabaseUrl = getValidSupabaseUrl(rawUrl);

const cleanedKey = cleanEnvValue(rawAnonKey);
const supabaseAnonKey =
  cleanedKey && !cleanedKey.includes('YOUR_SUPABASE_ANON_KEY')
    ? cleanedKey
    : '';

export const hasInvalidSupabaseUrl =
  Boolean(cleanEnvValue(rawUrl)) &&
  !cleanEnvValue(rawUrl).includes('YOUR_PROJECT_REF') &&
  !supabaseUrl;

function createSafeSupabaseClient(
  url: string,
  anonKey: string,
): SupabaseClient | null {
  if (!url || !anonKey) return null;
  try {
    return createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch (err) {
    console.warn('Supabase client could not be initialized:', err);
    return null;
  }
}

export const supabase: SupabaseClient | null = createSafeSupabaseClient(
  supabaseUrl,
  supabaseAnonKey,
);

export const isSupabaseConfigured = Boolean(supabase);

export interface StudioProfileRow {
  id: string;
  wordmark: string;
  full_name: string;
  headline: string;
  tagline: string;
  intro_note: string;
  hero_description: string;
  bio: string;
  location: string;
  founded_year: string;
  websites_display_count: string;
  industries_served_count: string;
  socials: SocialLink[] | null;
  updated_at?: string;
}

export interface HostedSiteRow {
  id: string;
  title: string;
  slug: string;
  category: string;
  year: string;
  client: string;
  summary: string;
  role: string;
  stack: string;
  accent_color: string;
  palette: string[] | null;
  hosting_mode: string;
  html_content: string | null;
  external_url: string | null;
  featured: boolean | null;
  is_private: boolean | null;
  appearance: CardAppearance | null;
  created_at: number;
}

export interface ClientReviewRow {
  id: string;
  client_name: string;
  business: string;
  quote: string;
  rating: number;
  year: string;
  hidden: boolean | null;
  created_at: number;
}

const VALID_CATEGORIES = new Set<Exclude<SiteCategory, 'All'>>([
  'Product',
  'Editorial',
  'E-Commerce',
  'Architecture',
  'Interactive',
]);

function normalizeSocials(raw: unknown): SocialLink[] {
  if (!Array.isArray(raw)) return DEFAULT_STUDIO_PROFILE.socials;
  const cleaned = raw
    .filter((item): item is SocialLink => {
      return (
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as SocialLink).id === 'string' &&
        typeof (item as SocialLink).platform === 'string'
      );
    })
    .map((item) => ({
      id: item.id.slice(0, 64),
      platform: item.platform.slice(0, 64),
      handle: typeof item.handle === 'string' ? item.handle.slice(0, 160) : '',
      url: typeof item.url === 'string' ? item.url.slice(0, 400) : '',
    }));
  return cleaned.length > 0 ? cleaned : DEFAULT_STUDIO_PROFILE.socials;
}

export function mapProfileRowToApp(row: StudioProfileRow): StudioProfile {
  return {
    wordmark: row.wordmark ?? DEFAULT_STUDIO_PROFILE.wordmark,
    fullName: row.full_name ?? DEFAULT_STUDIO_PROFILE.fullName,
    headline: row.headline ?? DEFAULT_STUDIO_PROFILE.headline,
    tagline: row.tagline ?? DEFAULT_STUDIO_PROFILE.tagline,
    introNote: row.intro_note ?? DEFAULT_STUDIO_PROFILE.introNote,
    heroDescription:
      row.hero_description ?? DEFAULT_STUDIO_PROFILE.heroDescription,
    bio: row.bio ?? DEFAULT_STUDIO_PROFILE.bio,
    location: row.location ?? '',
    foundedYear: row.founded_year ?? '',
    websitesDisplayCount: row.websites_display_count ?? '',
    industriesServedCount: row.industries_served_count ?? '',
    socials: normalizeSocials(row.socials),
  };
}

export function mapProfileAppToRow(profile: StudioProfile): StudioProfileRow {
  return {
    id: 'main',
    wordmark: profile.wordmark.slice(0, 80),
    full_name: profile.fullName.slice(0, 80),
    headline: profile.headline.slice(0, 160),
    tagline: profile.tagline.slice(0, 160),
    intro_note: profile.introNote.slice(0, 160),
    hero_description: profile.heroDescription.slice(0, 1000),
    bio: profile.bio.slice(0, 2000),
    location: profile.location.slice(0, 120),
    founded_year: profile.foundedYear.slice(0, 16),
    websites_display_count: profile.websitesDisplayCount.slice(0, 24),
    industries_served_count: profile.industriesServedCount.slice(0, 24),
    socials: normalizeSocials(profile.socials),
    updated_at: new Date().toISOString(),
  };
}

export function mapSiteRowToApp(row: HostedSiteRow): HostedSite {
  const category = VALID_CATEGORIES.has(
    row.category as Exclude<SiteCategory, 'All'>
  )
    ? (row.category as Exclude<SiteCategory, 'All'>)
    : 'Product';
  const hostingMode: HostingMode =
    row.hosting_mode === 'html' ? 'html' : 'url';

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category,
    year: row.year,
    client: row.client || '',
    summary: row.summary || '',
    role: row.role || '',
    stack: row.stack || (hostingMode === 'html' ? 'Hosted Website' : 'Live Website'),
    accentColor: row.accent_color || '#1b4aa8',
    palette: Array.isArray(row.palette) ? row.palette : ['#1b4aa8', '#0c0e12', '#f4f5f7'],
    hostingMode,
    htmlContent: row.html_content ?? undefined,
    externalUrl: row.external_url ?? undefined,
    featured: Boolean(row.featured),
    isCustom: true,
    isPrivate: Boolean(row.is_private),
    appearance: row.appearance ?? undefined,
    createdAt: Number(row.created_at) || Date.now(),
  };
}

export function mapSiteAppToRow(site: HostedSite): HostedSiteRow {
  return {
    id: site.id,
    title: site.title.trim().slice(0, 160),
    slug: site.slug.trim().slice(0, 160),
    category: VALID_CATEGORIES.has(site.category) ? site.category : 'Product',
    year: site.year.trim().slice(0, 16),
    client: site.client.trim().slice(0, 160),
    summary: site.summary.trim().slice(0, 1200),
    role: site.role.trim().slice(0, 160),
    stack: site.stack.trim().slice(0, 160) || 'Live Website',
    accent_color: site.accentColor.trim().slice(0, 32) || '#1b4aa8',
    palette: Array.isArray(site.palette) ? site.palette.slice(0, 5) : [],
    hosting_mode: site.hostingMode === 'html' ? 'html' : 'url',
    html_content: site.htmlContent ?? null,
    external_url: site.externalUrl ?? null,
    featured: Boolean(site.featured),
    is_private: Boolean(site.isPrivate),
    appearance: site.appearance ?? null,
    created_at: site.createdAt || Date.now(),
  };
}

export function mapReviewRowToApp(row: ClientReviewRow): ClientReview {
  return {
    id: row.id,
    clientName: row.client_name,
    business: row.business || '',
    quote: row.quote,
    rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
    year: row.year || String(new Date().getFullYear()),
    hidden: Boolean(row.hidden),
    createdAt: Number(row.created_at) || Date.now(),
  };
}

export function mapReviewAppToRow(review: ClientReview): ClientReviewRow {
  return {
    id: review.id,
    client_name: review.clientName.trim().slice(0, 120),
    business: review.business.trim().slice(0, 160),
    quote: review.quote.trim().slice(0, 1500),
    rating: Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5))),
    year: review.year.trim().slice(0, 16) || String(new Date().getFullYear()),
    hidden: Boolean(review.hidden),
    created_at: review.createdAt || Date.now(),
  };
}
