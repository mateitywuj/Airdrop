import { motion } from 'framer-motion';

export interface StagedPhase {
  label: string;
  detail: string;
  durationMs: number;
}

interface StagedProgressProps {
  phases: StagedPhase[];
  activeIndex: number;
  tone?: 'gold' | 'emerald';
}

export function StagedProgress({
  phases,
  activeIndex,
  tone = 'gold',
}: StagedProgressProps) {
  const safeIndex = Math.max(0, Math.min(activeIndex, phases.length - 1));
  const current = phases[safeIndex];
  const progress = ((safeIndex + 1) / Math.max(1, phases.length)) * 100;
  const barColor =
    tone === 'emerald'
      ? 'bg-gradient-to-r from-[#059669] to-[#34d399]'
      : 'bg-gradient-to-r from-[#b89222] via-[#d4af37] to-[#f0d77b]';

  return (
    <div className="space-y-3" role="status" aria-live="polite">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="font-medium text-zinc-100">{current.label}</span>
        <span className="font-mono-tabular text-zinc-400 shrink-0">
          Step {safeIndex + 1} / {phases.length}
        </span>
      </div>

      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: progress / 100 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: 'left' }}
          className={`relative h-full w-full overflow-hidden ${barColor}`}
        >
          <span
            aria-hidden="true"
            className="animate-shimmer-rail absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
          />
        </motion.div>
      </div>

      <p className="text-xs leading-relaxed text-zinc-400">{current.detail}</p>
    </div>
  );
}
