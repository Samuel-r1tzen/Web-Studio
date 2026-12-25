import { isSafeHref } from '../components/SocialIcon';
import { DEFAULT_STUDIO_PROFILE } from '../data/showcaseSites';
import type { ClientReview, HostedSite, StudioProfile } from '../types/studio';
import {
  mapProfileAppToRow,
  mapProfileRowToApp,
  mapReviewAppToRow,
  mapReviewRowToApp,
  mapSiteAppToRow,
  mapSiteRowToApp,
  supabase,
  type ClientReviewRow,
  type HostedSiteRow,
  type StudioProfileRow,
} from './supabase';

export type StoreResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface StudioSnapshot {
  profile: StudioProfile;
  sites: HostedSite[];
  reviews: ClientReview[];
}

function getClient() {
  if (!supabase) {
    return null;
  }
  return supabase;
}

export async function checkIsStudioAdmin(userId: string): Promise<boolean> {
  const client = getClient();
  if (!client || !userId) return false;
  const { data, error } = await client
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) return false;
  return Boolean(data?.user_id);
}

export async function fetchStudioSnapshot(): Promise<StoreResult<StudioSnapshot>> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const [profileRes, sitesRes, reviewsRes] = await Promise.all([
    client
      .from('studio_profile')
      .select('*')
      .eq('id', 'main')
      .maybeSingle(),
    client
      .from('hosted_sites')
      .select('*')
      .order('created_at', { ascending: false }),
    client
      .from('client_reviews')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  if (profileRes.error) {
    return { ok: false, error: profileRes.error.message };
  }
  if (sitesRes.error) {
    return { ok: false, error: sitesRes.error.message };
  }
  if (reviewsRes.error) {
    return { ok: false, error: reviewsRes.error.message };
  }

  const profile = profileRes.data
    ? mapProfileRowToApp(profileRes.data as StudioProfileRow)
    : DEFAULT_STUDIO_PROFILE;
  const sites = ((sitesRes.data || []) as HostedSiteRow[]).map(mapSiteRowToApp);
  const reviews = ((reviewsRes.data || []) as ClientReviewRow[]).map(
    mapReviewRowToApp
  );

  return { ok: true, data: { profile, sites, reviews } };
}

export async function saveStudioProfileToDb(
  profile: StudioProfile
): Promise<StoreResult<StudioProfile>> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const sanitized: StudioProfile = {
    ...profile,
    socials: profile.socials.map((s) => ({
      ...s,
      url: s.url.trim() && isSafeHref(s.url.trim()) ? s.url.trim() : '',
    })),
  };

  const payload = mapProfileAppToRow(sanitized);
  const { data, error } = await client
    .from('studio_profile')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: mapProfileRowToApp(data as StudioProfileRow) };
}

export async function saveHostedSiteToDb(
  site: HostedSite
): Promise<StoreResult<HostedSite>> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  if (site.externalUrl && !isSafeHref(site.externalUrl)) {
    return { ok: false, error: 'Website URL must use http:// or https://.' };
  }

  const payload = mapSiteAppToRow(site);
  const { data, error } = await client
    .from('hosted_sites')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: mapSiteRowToApp(data as HostedSiteRow) };
}

export async function updateSiteVisibilityInDb(
  siteId: string,
  isPrivate: boolean
): Promise<StoreResult> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('hosted_sites')
    .update({ is_private: isPrivate, updated_at: new Date().toISOString() })
    .eq('id', siteId);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: undefined };
}

export async function deleteHostedSiteFromDb(siteId: string): Promise<StoreResult> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('hosted_sites')
    .delete()
    .eq('id', siteId);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: undefined };
}

export async function saveClientReviewToDb(
  review: ClientReview
): Promise<StoreResult<ClientReview>> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const payload = mapReviewAppToRow(review);
  const { data, error } = await client
    .from('client_reviews')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: mapReviewRowToApp(data as ClientReviewRow) };
}

export async function updateReviewHiddenInDb(
  reviewId: string,
  hidden: boolean
): Promise<StoreResult> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('client_reviews')
    .update({ hidden, updated_at: new Date().toISOString() })
    .eq('id', reviewId);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: undefined };
}

export async function deleteClientReviewFromDb(reviewId: string): Promise<StoreResult> {
  const client = getClient();
  if (!client) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { error } = await client
    .from('client_reviews')
    .delete()
    .eq('id', reviewId);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: undefined };
}
