import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  FileText,
  Lock,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import { HostedSite } from '../types/studio';
import { MonitorIconSvg } from './MonitorLoader';
import { isSafeHref } from './SocialIcon';

type ViewportSize = 'desktop' | 'tablet' | 'mobile';
type ModalTab = 'preview' | 'notes';

interface PreviewModalProps {
  site: HostedSite | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  hasMultiple: boolean;
}

const VIEWPORT_WIDTHS: Record<ViewportSize, string> = {
  desktop: 'w-full',
  tablet: 'w-[768px] max-w-full',
  mobile: 'w-[390px] max-w-full',
};

export function PreviewModal({
  site,
  onClose,
  onPrev,
  onNext,
  hasMultiple,
}: PreviewModalProps) {
  const [viewport, setViewport] = useState<ViewportSize>('desktop');
  const [tab, setTab] = useState<ModalTab>('preview');
  const [frameLoading, setFrameLoading] = useState(true);

  useEffect(() => {
    if (!site) return;
    setTab('preview');
    setViewport('desktop');
    setFrameLoading(true);
    const timer = window.setTimeout(() => setFrameLoading(false), 680);
    return () => window.clearTimeout(timer);
  }, [site?.id]);

  useEffect(() => {
    if (!site) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && hasMultiple) onPrev();
      if (e.key === 'ArrowRight' && hasMultiple) onNext();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [site, hasMultiple, onClose, onPrev, onNext]);

  if (!site) return null;

  const safeExternalUrl =
    site.hostingMode === 'url' && site.externalUrl && isSafeHref(site.externalUrl)
      ? site.externalUrl
      : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#05060a]/92 backdrop-blur-sm p-2 sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${site.title} website preview`}
      onClick={onClose}
    >
      <div
        className="flex flex-col w-full h-full max-w-[1440px] bg-[#0c0e12] border border-[#262a32] rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Browser Chrome (View-only: no source code or URL header) */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#14171c] border-b border-[#262a32]">
          {/* Left: Site Title & Prev/Next */}
          <div className="flex items-center gap-3 min-w-0">
            {hasMultiple && (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onPrev}
                  className="p-1.5 rounded-md text-[#a8adb6] hover:text-[#f4f5f7] hover:bg-[#262a32] transition-colors cursor-pointer"
                  aria-label="Previous website"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  className="p-1.5 rounded-md text-[#a8adb6] hover:text-[#f4f5f7] hover:bg-[#262a32] transition-colors cursor-pointer"
                  aria-label="Next website"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-archivo-intro text-sm sm:text-base text-[#f4f5f7] truncate">
                {site.title}
              </h2>
              {site.isPrivate && (
                <Lock
                  className="w-3.5 h-3.5 text-[#7ea2ea] shrink-0"
                  aria-label="Private site"
                />
              )}
              <span className="hidden sm:inline font-jetbrains text-xs text-[#6a707b] truncate">
                · {site.category} · {site.year}
              </span>
            </div>
          </div>

          {/* Center: View / Notes Tabs only */}
          <div className="flex items-center gap-1 p-1 bg-[#05060a] border border-[#262a32] rounded-lg order-3 sm:order-2 w-full sm:w-auto justify-center">
            <button
              type="button"
              onClick={() => setTab('preview')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-jetbrains text-xs transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'preview'
                  ? 'bg-[#1b4aa8] text-[#f4f5f7]'
                  : 'text-[#a8adb6] hover:text-[#f4f5f7]'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Live View
            </button>
            <button
              type="button"
              onClick={() => setTab('notes')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-jetbrains text-xs transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'notes'
                  ? 'bg-[#1b4aa8] text-[#f4f5f7]'
                  : 'text-[#a8adb6] hover:text-[#f4f5f7]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              About
            </button>
          </div>

          {/* Right: Viewport Switcher & Close */}
          <div className="flex items-center gap-2 order-2 sm:order-3 shrink-0">
            {tab === 'preview' && (
              <div className="hidden lg:flex items-center gap-0.5 p-1 bg-[#05060a] border border-[#262a32] rounded-lg">
                {(
                  [
                    { id: 'desktop', icon: Monitor, label: 'Desktop viewport' },
                    { id: 'tablet', icon: Tablet, label: 'Tablet viewport' },
                    { id: 'mobile', icon: Smartphone, label: 'Mobile viewport' },
                  ] as const
                ).map(({ id, icon: Icon, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setViewport(id)}
                    aria-label={label}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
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

            {safeExternalUrl && (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-md text-[#a8adb6] hover:text-[#f4f5f7] hover:bg-[#262a32] transition-colors"
                aria-label="Open website in new tab"
                title="Open live website"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-md text-[#a8adb6] hover:text-[#f4f5f7] hover:bg-[#262a32] transition-colors cursor-pointer"
              aria-label="Close preview"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body Content */}
        <div className="relative flex-1 overflow-auto bg-[#05060a]">
          {tab === 'preview' && (
            <div className="relative w-full h-full flex justify-center items-stretch p-0 sm:p-4">
              {frameLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0c0e12]">
                  <div className="w-24 h-24 rounded-full overflow-hidden">
                    <MonitorIconSvg className="w-full h-full" />
                  </div>
                  <p className="font-jetbrains text-xs text-[#a8adb6] mt-4">
                    <span className="text-[#7ea2ea] mr-1.5">//</span>
                    Opening {site.title}
                  </p>
                </div>
              )}

              <div
                className={`h-full min-h-[520px] bg-[#0c0e12] transition-all duration-300 ${
                  VIEWPORT_WIDTHS[viewport]
                } ${
                  viewport !== 'desktop'
                    ? 'border border-[#262a32] rounded-lg overflow-hidden shadow-xl'
                    : 'rounded-none sm:rounded-lg overflow-hidden border-0 sm:border sm:border-[#262a32]'
                }`}
              >
                {safeExternalUrl ? (
                  <iframe
                    title={`${site.title} live site`}
                    src={safeExternalUrl}
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                    className="w-full h-full border-0 bg-white"
                  />
                ) : (
                  <iframe
                    title={`${site.title} live preview`}
                    srcDoc={site.htmlContent}
                    sandbox="allow-scripts"
                    className="w-full h-full border-0 bg-white"
                  />
                )}
              </div>
            </div>
          )}

          {tab === 'notes' && (
            <div className="max-w-3xl mx-auto p-6 sm:p-10 space-y-8">
              <div>
                <p className="font-jetbrains text-xs text-[#7ea2ea] mb-3">
                  // Project overview
                </p>
                <h3 className="font-archivo-wide text-2xl sm:text-3xl text-[#f4f5f7]">
                  {site.title}
                </h3>
                <p className="mt-4 text-base text-[#a8adb6] leading-relaxed max-w-[65ch]">
                  {site.summary}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 border-y border-[#262a32] py-6">
                <div>
                  <p className="font-jetbrains text-xs text-[#6a707b]">Client</p>
                  <p className="mt-1.5 text-sm text-[#f4f5f7]">{site.client}</p>
                </div>
                <div>
                  <p className="font-jetbrains text-xs text-[#6a707b]">Role</p>
                  <p className="mt-1.5 text-sm text-[#f4f5f7]">{site.role}</p>
                </div>
                <div>
                  <p className="font-jetbrains text-xs text-[#6a707b]">Year</p>
                  <p className="mt-1.5 text-sm text-[#f4f5f7] font-jetbrains tabular-nums">
                    {site.year}
                  </p>
                </div>
                <div>
                  <p className="font-jetbrains text-xs text-[#6a707b]">Category</p>
                  <p className="mt-1.5 text-sm text-[#f4f5f7]">{site.category}</p>
                </div>
              </div>

              {site.palette.length > 0 && (
                <div>
                  <p className="font-jetbrains text-xs text-[#6a707b] mb-3">
                    Color palette
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {site.palette.map((hex) => (
                      <div
                        key={hex}
                        className="flex items-center gap-2.5 pr-3.5 py-1.5 pl-1.5 rounded-md bg-[#14171c] border border-[#262a32]"
                      >
                        <span
                          className="w-6 h-6 rounded-sm border border-white/10"
                          style={{ backgroundColor: hex }}
                        />
                        <span className="font-jetbrains text-xs text-[#f4f5f7]">
                          {hex}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {safeExternalUrl && (
                <div>
                  <p className="font-jetbrains text-xs text-[#6a707b] mb-2">
                    Live destination
                  </p>
                  <a
                    href={safeExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-jetbrains text-sm text-[#7ea2ea] hover:text-[#f4f5f7] transition-colors"
                  >
                    {safeExternalUrl}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
