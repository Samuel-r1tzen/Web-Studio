import { useEffect, useRef, useState } from 'react';
import { Globe } from 'lucide-react';
import { HostedSite } from '../types/studio';
import { isSafeHref } from './SocialIcon';

interface SiteThumbnailProps {
  site: HostedSite;
  aspectClass?: string;
}

const VIRTUAL_WIDTH = 1120;

export function SiteThumbnail({
  site,
  aspectClass = 'aspect-[16/10]',
}: SiteThumbnailProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.45);
  const [virtualHeight, setVirtualHeight] = useState(700);
  const [loaded, setLoaded] = useState(false);

  const previewMode = site.appearance?.previewMode ?? 'embed';

  useEffect(() => {
    setLoaded(false);
  }, [site.externalUrl, site.htmlContent, previewMode]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nextScale = rect.width / VIRTUAL_WIDTH;
      setScale(nextScale);
      setVirtualHeight(Math.ceil(rect.height / nextScale));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const safeUrl =
    site.hostingMode === 'url' && site.externalUrl && isSafeHref(site.externalUrl)
      ? site.externalUrl
      : null;

  // Stylized cover mode (chosen in /admin appearance designer, or fallback when URL is missing)
  if (
    (site.hostingMode === 'url' && (previewMode === 'cover' || !safeUrl)) ||
    (site.hostingMode === 'html' && previewMode === 'cover')
  ) {
    return (
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden bg-[#0c0e12] ${aspectClass}`}
      >
        <div
          className="absolute inset-0 flex flex-col justify-between p-6 sm:p-7"
          style={{
            background: `radial-gradient(circle at 82% 18%, ${site.accentColor}40 0%, #0c0e12 58%, #05060a 100%)`,
          }}
        >
          <div className="flex items-center gap-2 font-jetbrains text-xs text-[#a8adb6]">
            <Globe className="w-3.5 h-3.5 shrink-0" style={{ color: site.accentColor }} />
            <span className="truncate">
              {safeUrl ? safeUrl.replace(/^https?:\/\//, '') : site.title}
            </span>
          </div>
          <div>
            <p className="font-archivo-wide text-2xl sm:text-3xl text-[#f4f5f7] leading-tight tracking-[-0.01em]">
              {site.title}
            </p>
            <p className="font-jetbrains text-xs text-[#a8adb6] mt-2">
              {site.category} · {site.year}
              {site.client ? ` · ${site.client}` : ''}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-[#0c0e12] ${aspectClass}`}
    >
      {!loaded && (
        <div
          className="absolute inset-0 flex flex-col justify-between p-6 bg-[#0c0e12]"
          style={{
            background: `radial-gradient(circle at 80% 20%, ${site.accentColor}22 0%, #0c0e12 65%)`,
          }}
        >
          <div className="flex items-center gap-2 font-jetbrains text-[11px] text-[#6a707b]">
            <Globe className="w-3.5 h-3.5" style={{ color: site.accentColor }} />
            <span className="truncate">
              {safeUrl
                ? safeUrl.replace(/^https?:\/\//, '')
                : site.title || 'Loading preview'}
            </span>
          </div>
          <div className="space-y-2.5">
            <div className="h-5 w-1/2 rounded-sm bg-[#1b2029]" />
            <div className="h-3 w-1/3 rounded-sm bg-[#14171c]" />
          </div>
        </div>
      )}

      {safeUrl ? (
        <iframe
          title={`${site.title} live website preview`}
          src={safeUrl}
          sandbox="allow-scripts allow-same-origin allow-forms"
          loading="lazy"
          tabIndex={-1}
          onLoad={() => setLoaded(true)}
          style={{
            width: `${VIRTUAL_WIDTH}px`,
            height: `${virtualHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className={`pointer-events-none border-0 bg-white transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      ) : (
        site.htmlContent && (
          <iframe
            title={`${site.title} preview`}
            srcDoc={site.htmlContent}
            sandbox="allow-scripts"
            loading="lazy"
            tabIndex={-1}
            onLoad={() => setLoaded(true)}
            style={{
              width: `${VIRTUAL_WIDTH}px`,
              height: `${virtualHeight}px`,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
            className={`pointer-events-none border-0 bg-white transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )
      )}

      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05060a]/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        aria-hidden="true"
      />
    </div>
  );
}
