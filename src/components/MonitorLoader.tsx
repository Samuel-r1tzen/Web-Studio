import { useEffect, useState } from 'react';

interface MonitorIconSvgProps {
  className?: string;
}

/**
 * Exact Build Monitor Icon Animation SVG provided for Samuel Studios.
 * Animates background, circle fill, grid, outer ring, monitor frame,
 * divider line, blue status dot, stand neck, stand base, and scanline.
 */
export function MonitorIconSvg({ className = '' }: MonitorIconSvgProps) {
  return (
    <svg
      viewBox="0 0 1000 1000"
      xmlns="http://www.w3.org/2000/svg"
      className={`monitor-loader-svg ${className}`}
      role="img"
      aria-label="Samuel Studios animated monitor logo"
    >
      <defs>
        <radialGradient id="bgGrad" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#091a42" />
          <stop offset="65%" stopColor="#040b20" />
          <stop offset="100%" stopColor="#01030a" />
        </radialGradient>

        <radialGradient id="circleGrad" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#0e2f75" />
          <stop offset="70%" stopColor="#0a2054" />
          <stop offset="100%" stopColor="#081a45" />
        </radialGradient>

        <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
          <path
            d="M 60 0 L 0 0 0 60"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.18"
            strokeWidth="2"
          />
        </pattern>

        <clipPath id="circleClip">
          <circle cx="500" cy="500" r="435" />
        </clipPath>

        <clipPath id="screenClip">
          <rect x="286" y="299" width="428" height="298" rx="42" />
        </clipPath>

        <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6ea8ff" stopOpacity="0" />
          <stop offset="50%" stopColor="#6ea8ff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#6ea8ff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Background */}
      <rect className="base-bg" width="1000" height="1000" fill="url(#bgGrad)" />

      {/* Main circle fill */}
      <circle className="circle-fill" cx="500" cy="500" r="435" fill="url(#circleGrad)" />

      {/* Grid inside circle */}
      <g className="grid" clipPath="url(#circleClip)">
        <rect x="0" y="0" width="1000" height="1000" fill="url(#grid)" />
      </g>

      {/* Outer ring */}
      <circle
        className="ring"
        cx="500"
        cy="500"
        r="435"
        fill="none"
        stroke="#ffffff"
        strokeWidth="6"
        pathLength={100}
      />

      {/* Monitor build group */}
      <g>
        {/* Scanline behind frame */}
        <g clipPath="url(#screenClip)">
          <rect
            className="scan"
            x="286"
            y="299"
            width="428"
            height="70"
            fill="url(#scanGrad)"
          />
        </g>

        {/* Monitor frame */}
        <rect
          className="frame"
          x="272"
          y="285"
          width="456"
          height="326"
          rx="54"
          fill="none"
          stroke="#ffffff"
          strokeWidth="27"
          strokeLinejoin="round"
          pathLength={100}
        />

        {/* Header divider */}
        <line
          className="divider"
          x1="272"
          y1="386"
          x2="728"
          y2="386"
          stroke="#ffffff"
          strokeWidth="22"
          pathLength={100}
        />

        {/* Blue status dot */}
        <circle className="dot" cx="350" cy="342" r="30" fill="#6ea8ff" />

        {/* Stand neck */}
        <line
          className="neck"
          x1="500"
          y1="610"
          x2="500"
          y2="678"
          stroke="#ffffff"
          strokeWidth="27"
          pathLength={100}
        />

        {/* Stand base */}
        <line
          className="base"
          x1="398"
          y1="680"
          x2="602"
          y2="680"
          stroke="#ffffff"
          strokeWidth="27"
          strokeLinecap="round"
          pathLength={100}
        />
      </g>
    </svg>
  );
}

interface IntroLoaderProps {
  visible: boolean;
  onComplete: () => void;
  replayKey: number;
}

export function IntroLoader({ visible, onComplete, replayKey }: IntroLoaderProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setExiting(false);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const exitDelay = prefersReduced ? 450 : 3250;
    const doneDelay = prefersReduced ? 750 : 3750;

    const exitTimer = window.setTimeout(() => {
      setExiting(true);
    }, exitDelay);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, doneDelay);

    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [visible, replayKey, onComplete]);

  if (!visible) return null;

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(onComplete, 260);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#02040a] transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label="Loading The Web Studio by Samuel Robert"
    >
      <div
        className={`flex flex-col items-center justify-center transition-transform duration-500 ${
          exiting ? 'scale-95' : 'scale-100'
        }`}
      >
        <div className="relative w-[min(68vmin,420px)] h-[min(68vmin,420px)] overflow-hidden rounded-full">
          <MonitorIconSvg key={replayKey} className="w-full h-full" />
        </div>

        <div className="mt-6 text-center px-6">
          <p className="font-archivo-wide text-xl sm:text-2xl text-[#f4f5f7] tracking-[-0.01em]">
            Samuel Studios
          </p>
          <p className="font-jetbrains text-xs sm:text-sm text-[#a8adb6] mt-2">
            <span className="text-[#7ea2ea] mr-2">//</span>
            The Web Studio by Samuel Robert
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSkip}
        className="font-jetbrains text-xs text-[#a8adb6] hover:text-[#f4f5f7] border border-[#262a32] hover:border-[#5b8def] bg-[#0c0e12]/80 px-4 py-2 rounded-md transition-colors fixed bottom-6 right-6 cursor-pointer whitespace-nowrap"
      >
        Skip intro
      </button>
    </div>
  );
}
