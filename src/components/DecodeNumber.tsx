import { useEffect, useState } from 'react';

interface DecodeNumberProps {
  value: number;
  className?: string;
  durationMs?: number;
}

/**
 * Smooth ease-out numeric count-up that preserves distinct values across
 * single-digit and multi-digit KPI cards while honoring prefers-reduced-motion.
 */
export function DecodeNumber({
  value,
  className = '',
  durationMs = 680,
}: DecodeNumberProps) {
  const formatted = value.toLocaleString('en-US');
  const [display, setDisplay] = useState(formatted);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || value <= 0) {
      setDisplay(formatted);
      return;
    }

    let start: number | null = null;
    let frameId = 0;

    const tick = (now: number) => {
      if (start === null) start = now;
      const progress = Math.max(0, Math.min(1, (now - start) / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(eased * value);
      setDisplay(progress < 1 ? current.toLocaleString('en-US') : formatted);

      if (progress < 1) {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value, formatted, durationMs]);

  return (
    <span className={className} aria-label={formatted}>
      {display}
    </span>
  );
}
