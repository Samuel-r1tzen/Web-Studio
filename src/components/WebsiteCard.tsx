import { ArrowUpRight } from 'lucide-react';
import {
  CardAspectRatio,
  CardSurfaceStyle,
  DEFAULT_CARD_APPEARANCE,
  HostedSite,
} from '../types/studio';
import { SiteThumbnail } from './SiteThumbnail';

interface WebsiteCardProps {
  site: HostedSite;
  onClick?: () => void;
  className?: string;
  overrideAspect?: string;
}

const ASPECT_CLASSES: Record<CardAspectRatio, string> = {
  '16/10': 'aspect-[16/10]',
  '4/3': 'aspect-[4/3]',
  '5/4': 'aspect-[5/4]',
};

const SURFACE_CLASSES: Record<CardSurfaceStyle, string> = {
  dark: 'bg-[#14171c] border-[#262a32] hover:border-[#5b8def]/70',
  navy: 'bg-[#081226] border-[#1b4aa8]/60 hover:border-[#5b8def]',
  minimal: 'bg-[#05060a] border-[#262a32] hover:border-[#6a707b]',
};

export function WebsiteCard({
  site,
  onClick,
  className = '',
  overrideAspect,
}: WebsiteCardProps) {
  const appearance = { ...DEFAULT_CARD_APPEARANCE, ...(site.appearance || {}) };
  const aspectClass = overrideAspect || ASPECT_CLASSES[appearance.aspectRatio];
  const surfaceClass = SURFACE_CLASSES[appearance.surfaceStyle];

  const displayAddress =
    site.hostingMode === 'url' && site.externalUrl
      ? site.externalUrl.replace(/^https?:\/\//, '')
      : site.title;

  return (
    <article
      className={`group flex flex-col rounded-xl border overflow-hidden transition-colors duration-200 ${surfaceClass} ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
      style={
        appearance.surfaceStyle === 'navy'
          ? {
              boxShadow: `0 0 42px -12px ${site.accentColor}66`,
            }
          : undefined
      }
      onClick={onClick}
    >
      {/* Minimal Browser Frame Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#0c0e12] border-b border-[#262a32]">
        <span className="font-jetbrains text-[11px] text-[#6a707b] truncate">
          {displayAddress}
        </span>
        <span className="inline-flex items-center gap-1 font-jetbrains text-[11px] text-[#a8adb6] group-hover:text-[#7ea2ea] transition-colors shrink-0">
          View site
          <ArrowUpRight className="w-3 h-3" />
        </span>
      </div>

      {/* Live Preview or Stylized Cover */}
      <SiteThumbnail site={site} aspectClass={aspectClass} />

      {/* Card Body — Zero-Pill Unboxed Metadata */}
      <div className="flex-1 flex flex-col justify-between p-5 sm:p-6">
        <div>
          <p className="font-jetbrains text-xs text-[#a8adb6]">
            <span>{site.category}</span>
            <span className="mx-2 text-[#6a707b]" aria-hidden="true">
              ·
            </span>
            <span className="tabular-nums">{site.year}</span>
            {appearance.showClient && site.client && (
              <>
                <span className="mx-2 text-[#6a707b]" aria-hidden="true">
                  ·
                </span>
                <span>{site.client}</span>
              </>
            )}
          </p>

          <h3 className="mt-2.5 font-archivo-wide text-xl sm:text-2xl text-[#f4f5f7] tracking-[-0.01em] transition-colors">
            <span className="group-hover:text-[#7ea2ea] transition-colors">
              {site.title}
            </span>
          </h3>

          {site.summary && (
            <p className="mt-2.5 text-sm text-[#a8adb6] leading-relaxed line-clamp-2 max-w-[60ch]">
              {site.summary}
            </p>
          )}
        </div>

        {(appearance.showPalette || site.role) && (
          <div className="mt-5 pt-4 border-t border-[#262a32] flex items-center justify-between gap-4">
            <span className="font-jetbrains text-[11px] text-[#6a707b] truncate">
              {site.role || 'Web Design'}
            </span>
            {appearance.showPalette && site.palette.length > 0 && (
              <div className="flex items-center gap-1.5 shrink-0">
                {site.palette.slice(0, 4).map((hex) => (
                  <span
                    key={hex}
                    className="w-3 h-3 rounded-full border border-white/15"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
