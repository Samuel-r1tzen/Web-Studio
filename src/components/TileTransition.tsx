import { useEffect } from 'react';

interface TileTransitionProps {
  active: boolean;
  transitionKey: number;
  onCovered: () => void;
  onDone: () => void;
}

const TILE_COUNT = 6;

/**
 * Full-viewport staggered vertical tiling-up transition.
 * Tiles sweep up from below to cover the viewport, trigger the instant jump
 * via onCovered(), then continue upward off-screen to reveal the target section.
 */
export function TileTransition({
  active,
  transitionKey,
  onCovered,
  onDone,
}: TileTransitionProps) {
  useEffect(() => {
    if (!active) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      onCovered();
      onDone();
      return;
    }

    const coverTimer = window.setTimeout(() => {
      onCovered();
    }, 390);

    const doneTimer = window.setTimeout(() => {
      onDone();
    }, 920);

    return () => {
      window.clearTimeout(coverTimer);
      window.clearTimeout(doneTimer);
    };
  }, [active, transitionKey, onCovered, onDone]);

  if (!active) return null;

  return (
    <div
      key={transitionKey}
      className="fixed inset-0 z-50 pointer-events-none flex overflow-hidden"
      aria-hidden="true"
    >
      {Array.from({ length: TILE_COUNT }).map((_, i) => (
        <div
          key={i}
          className="relative flex-1 h-full studio-tile-up border-r last:border-r-0 border-[#262a32]/70"
          style={{
            animationDelay: `${i * 48}ms`,
            background:
              i % 2 === 0
                ? 'linear-gradient(180deg, #1b4aa8 0%, #0c0e12 10%, #05060a 100%)'
                : 'linear-gradient(180deg, #5b8def 0%, #14171c 8%, #05060a 100%)',
          }}
        />
      ))}
    </div>
  );
}
