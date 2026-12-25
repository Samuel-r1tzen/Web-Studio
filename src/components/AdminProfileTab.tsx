import { FormEvent, useEffect, useState } from 'react';
import { ArrowUpRight, Check, RotateCcw } from 'lucide-react';
import { StudioProfile } from '../types/studio';
import { SocialIcon } from './SocialIcon';

const LOGO_SRC = '/assets/aistudio/samuel-studios-profile-picture_a9a85e8f.png';

interface AdminProfileTabProps {
  profile: StudioProfile;
  isSupabaseMode: boolean;
  onSaveProfile: (
    next: StudioProfile,
  ) => Promise<{ ok: boolean; error?: string }> | { ok: boolean; error?: string };
}

export function AdminProfileTab({
  profile,
  isSupabaseMode,
  onSaveProfile,
}: AdminProfileTabProps) {
  const [draft, setDraft] = useState<StudioProfile>(profile);
  const [baseline, setBaseline] = useState<StudioProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState('');

  const isDirty = JSON.stringify(draft) !== JSON.stringify(baseline);

  useEffect(() => {
    setBaseline(profile);
    if (!isDirty) {
      setDraft(profile);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const updateField = <K extends keyof StudioProfile>(
    field: K,
    value: StudioProfile[K]
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setSavedNotice(false);
    if (saveError) setSaveError('');
  };

  const updateSocial = (id: string, field: 'handle' | 'url', value: string) => {
    setDraft((prev) => ({
      ...prev,
      socials: prev.socials.map((s) =>
        s.id === id ? { ...s, [field]: value } : s
      ),
    }));
    setSavedNotice(false);
    if (saveError) setSaveError('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSavedNotice(false);
    const result = await onSaveProfile(draft);
    setSaving(false);
    if (result.ok) {
      setBaseline(draft);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } else {
      setSaveError(result.error || 'Could not save profile changes.');
    }
  };

  const handleReset = () => {
    setDraft(baseline);
    setSavedNotice(false);
    setSaveError('');
  };

  const visibleStats = [
    draft.websitesDisplayCount.trim() !== ''
      ? {
          label: 'Websites on display',
          value: draft.websitesDisplayCount.trim(),
        }
      : null,
    draft.industriesServedCount.trim() !== ''
      ? {
          label: 'Industries served',
          value: draft.industriesServedCount.trim(),
        }
      : null,
    draft.foundedYear.trim() !== ''
      ? {
          label: 'Studio founded',
          value: draft.foundedYear.trim(),
        }
      : null,
  ].filter(Boolean) as { label: string; value: string }[];

  const activeSocials = draft.socials.filter((s) => s.handle.trim());

  const statsGridClass =
    visibleStats.length === 1
      ? 'grid-cols-1'
      : visibleStats.length === 2
        ? 'grid-cols-2'
        : 'grid-cols-3';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* LEFT: Editable Studio, Name, Descriptions, Stats & Socials Form */}
      <form
        onSubmit={handleSubmit}
        className="xl:col-span-5 rounded-xl bg-[#0c0e12] border border-[#262a32] p-6 space-y-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-jetbrains text-xs text-[#7ea2ea]">
              // Studio &amp; Homepage Profile
            </p>
            <p className="font-jetbrains text-[11px] text-[#6a707b] mt-1">
              Edit your name, descriptions, stats, and contact links. Changes
              preview live on the right.
            </p>
          </div>
          {isDirty && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#14171c] hover:bg-[#262a32] border border-[#262a32] font-jetbrains text-[11px] text-[#a8adb6] hover:text-[#f4f5f7] cursor-pointer shrink-0"
              title="Revert unsaved edits"
            >
              <RotateCcw className="w-3 h-3" />
              Revert
            </button>
          )}
        </div>

        {/* Identity */}
        <div className="space-y-4 pt-4 border-t border-[#262a32]">
          <p className="font-jetbrains text-xs text-[#a8adb6]">
            01. Name &amp; identity
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#6a707b]">
                Your name
              </span>
              <input
                type="text"
                value={draft.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#6a707b]">
                Wordmark
              </span>
              <input
                type="text"
                value={draft.wordmark}
                onChange={(e) => updateField('wordmark', e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="font-jetbrains text-[11px] text-[#6a707b]">
              Tagline
            </span>
            <input
              type="text"
              value={draft.tagline}
              onChange={(e) => updateField('tagline', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#6a707b]">
                Name tag note
              </span>
              <input
                type="text"
                value={draft.introNote}
                onChange={(e) => updateField('introNote', e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#6a707b]">
                Location
              </span>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => updateField('location', e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
              />
            </label>
          </div>
        </div>

        {/* Descriptions */}
        <div className="space-y-4 pt-4 border-t border-[#262a32]">
          <p className="font-jetbrains text-xs text-[#a8adb6]">
            02. Headline &amp; descriptions
          </p>
          <label className="block space-y-1.5">
            <span className="font-jetbrains text-[11px] text-[#6a707b]">
              Homepage headline
            </span>
            <input
              type="text"
              value={draft.headline}
              onChange={(e) => updateField('headline', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-jetbrains text-[11px] text-[#6a707b]">
              Homepage description
            </span>
            <textarea
              rows={4}
              value={draft.heroDescription}
              onChange={(e) => updateField('heroDescription', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none resize-y"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="font-jetbrains text-[11px] text-[#6a707b]">
              About page description
            </span>
            <textarea
              rows={4}
              value={draft.bio}
              onChange={(e) => updateField('bio', e.target.value)}
              className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] text-sm text-[#f4f5f7] outline-none resize-y"
            />
          </label>
        </div>

        {/* Homepage Numbers */}
        <div className="space-y-4 pt-4 border-t border-[#262a32]">
          <div>
            <p className="font-jetbrains text-xs text-[#a8adb6]">
              03. Homepage numbers
            </p>
            <p className="font-jetbrains text-[11px] text-[#6a707b] mt-1">
              Leave blank to hide a number from the homepage.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#6a707b]">
                Websites on display
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={draft.websitesDisplayCount}
                onChange={(e) =>
                  updateField('websitesDisplayCount', e.target.value)
                }
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] tabular-nums outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#6a707b]">
                Industries served
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={draft.industriesServedCount}
                onChange={(e) =>
                  updateField('industriesServedCount', e.target.value)
                }
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] tabular-nums outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="font-jetbrains text-[11px] text-[#6a707b]">
                Studio founded
              </span>
              <input
                type="text"
                inputMode="numeric"
                value={draft.foundedYear}
                onChange={(e) => updateField('foundedYear', e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-sm text-[#f4f5f7] tabular-nums outline-none"
              />
            </label>
          </div>
        </div>

        {/* Social handles */}
        <div className="space-y-3 pt-4 border-t border-[#262a32]">
          <p className="font-jetbrains text-xs text-[#a8adb6]">
            04. Social handles &amp; links
          </p>
          {draft.socials.map((s) => (
            <div
              key={s.id}
              className="grid grid-cols-1 sm:grid-cols-[100px_1fr] gap-2 sm:items-center"
            >
              <span className="font-jetbrains text-xs text-[#a8adb6]">
                {s.platform}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={s.handle}
                  onChange={(e) => updateSocial(s.id, 'handle', e.target.value)}
                  aria-label={`${s.platform} handle`}
                  className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-xs font-bold text-[#f4f5f7] outline-none"
                />
                <input
                  type="text"
                  value={s.url}
                  onChange={(e) => updateSocial(s.id, 'url', e.target.value)}
                  aria-label={`${s.platform} link`}
                  className="w-full px-3 py-2 rounded-md bg-[#05060a] border border-[#262a32] focus:border-[#5b8def] font-jetbrains text-xs text-[#a8adb6] outline-none"
                />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-[#262a32] space-y-2.5">
          {saveError && (
            <p className="font-jetbrains text-[11px] text-red-400" role="alert">
              {saveError}
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <span className="font-jetbrains text-[11px] text-[#7ea2ea]">
              {saving
                ? 'Saving...'
                : savedNotice
                  ? isSupabaseMode
                    ? 'Published live to website'
                    : 'Saved in this browser'
                  : isDirty
                    ? 'Unsaved changes'
                    : 'Up to date'}
            </span>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#1b4aa8] hover:bg-[#2459c4] disabled:opacity-60 font-jetbrains font-bold text-xs text-[#f4f5f7] transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>

      {/* RIGHT: Live Preview of Homepage Hero, Stats Strip & About Note */}
      <div className="xl:col-span-7 space-y-6 xl:sticky xl:top-24">
        <div className="flex items-center justify-between">
          <p className="font-jetbrains text-xs text-[#7ea2ea]">
            // Live preview
          </p>
          <span className="font-jetbrains text-[11px] text-[#6a707b]">
            Updates as you type
          </span>
        </div>

        {/* Homepage Hero Preview */}
        <div className="rounded-xl bg-[#0c0e12] border border-[#262a32] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#14171c] border-b border-[#262a32] flex items-center justify-between">
            <span className="font-jetbrains text-[11px] text-[#a8adb6]">
              Homepage Preview
            </span>
            <span className="font-jetbrains text-[11px] text-[#6a707b]">
              {draft.wordmark}
            </span>
          </div>

          <div className="p-6 sm:p-8 studio-grid-bg grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div>
                {draft.tagline.trim() && (
                  <p className="font-jetbrains text-[11px] text-[#a8adb6] mb-3">
                    <span className="text-[#7ea2ea] mr-1.5">//</span>
                    {draft.tagline}
                  </p>
                )}
                {draft.headline.trim() && (
                  <h2 className="font-archivo-intro text-2xl sm:text-3xl leading-[1.06] text-[#f4f5f7] [text-wrap:balance]">
                    {draft.headline}
                  </h2>
                )}
                {draft.heroDescription.trim() && (
                  <p className="mt-4 text-sm text-[#a8adb6] leading-relaxed whitespace-pre-line">
                    {draft.heroDescription}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1b4aa8] font-jetbrains font-bold text-[11px] text-[#f4f5f7]">
                  Explore websites
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
                <span className="inline-flex items-center px-4 py-2 rounded-md bg-[#05060a] border border-[#262a32] font-jetbrains text-[11px] text-[#f4f5f7]">
                  About the studio
                </span>
              </div>
            </div>

            {/* Name Tag Panel Preview */}
            <div className="lg:col-span-5">
              <div className="relative h-full flex flex-col justify-between p-5 rounded-xl bg-[#05060a] border border-[#262a32] overflow-hidden">
                <div
                  className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full studio-profile-glow"
                  aria-hidden="true"
                />
                <div className="relative w-14 h-14">
                  <div className="absolute -inset-2 rounded-full bg-[#0a2559]/70 blur-xl" />
                  <img
                    src={LOGO_SRC}
                    alt={`${draft.fullName || 'Samuel Robert'} emblem`}
                    className="relative w-14 h-14 rounded-full object-cover border border-[#262a32]"
                  />
                  <span
                    className="absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full bg-[#5b8def] border-2 border-[#05060a]"
                    aria-hidden="true"
                  />
                </div>

                <div className="relative mt-5">
                  <p className="font-jetbrains text-[10px] text-[#a8adb6] mb-1">
                    <span className="text-[#5b8def] mr-1">//</span>
                    Web Designer &amp; Developer
                  </p>
                  <p className="font-archivo-wide text-xl text-[#f4f5f7] leading-tight break-words">
                    {draft.fullName}
                  </p>
                  {draft.introNote.trim() && (
                    <p className="font-jetbrains text-[11px] text-[#6a707b] mt-2">
                      {draft.introNote}
                    </p>
                  )}
                </div>

                {activeSocials.length > 0 && (
                  <div className="relative mt-5 pt-4 border-t border-[#262a32] grid grid-cols-1 gap-2.5">
                    {activeSocials.slice(0, 2).map((s) => (
                      <div key={s.id} className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-md bg-[#14171c] border border-[#262a32] flex items-center justify-center text-[#7ea2ea] shrink-0">
                          <SocialIcon platform={s.platform} className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <span className="block font-jetbrains text-[10px] text-[#6a707b]">
                            {s.platform}
                          </span>
                          <span className="block font-jetbrains font-bold text-[11px] text-[#f4f5f7] truncate">
                            {s.handle}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Summary Strip Preview */}
          {visibleStats.length > 0 && (
            <div
              className={`bg-[#05060a] border-t border-[#262a32] px-6 sm:px-8 py-5 grid ${statsGridClass} gap-6`}
            >
              {visibleStats.map((stat) => (
                <div key={stat.label}>
                  <p className="font-archivo-wide text-2xl text-[#f4f5f7] tabular-nums">
                    {stat.value}
                  </p>
                  <p className="font-jetbrains text-[11px] text-[#a8adb6] mt-1">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* About Description Preview */}
        <div className="rounded-xl bg-[#0c0e12] border border-[#262a32] overflow-hidden">
          <div className="px-4 py-2.5 bg-[#14171c] border-b border-[#262a32]">
            <span className="font-jetbrains text-[11px] text-[#a8adb6]">
              About Page Preview
            </span>
          </div>
          <div className="p-6 space-y-4">
            <h3 className="font-archivo-wide text-xl text-[#f4f5f7]">
              Hi, I’m {draft.fullName}.
            </h3>
            {draft.bio.trim() ? (
              <p className="text-sm text-[#a8adb6] leading-relaxed whitespace-pre-line max-w-[65ch]">
                {draft.bio}
              </p>
            ) : (
              <p className="font-jetbrains text-xs text-[#6a707b]">
                No description added yet.
              </p>
            )}
            <p className="font-jetbrains text-[11px] text-[#6a707b]">
              {[draft.location.trim(), draft.foundedYear.trim() ? `Founded ${draft.foundedYear.trim()}` : '']
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
