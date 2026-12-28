import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getCountdownParts } from '../utils/wardLogic';

interface RollingCountdownProps {
  targetIso: string;
  compact?: boolean;
}

function RollingDigit({ value }: { value: string }) {
  return (
    <span className="relative inline-flex h-[1.15em] w-[0.68em] items-center justify-center overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '75%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-75%', opacity: 0 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function TimeBlock({ value, label, compact }: { value: string; label: string; compact?: boolean }) {
  const digits = value.split('');
  return (
    <div className="flex flex-col items-center shrink-0">
      <div
        className={`font-mono-tabular font-semibold tracking-tight text-[#f4f4f5] leading-none flex items-center ${
          compact
            ? 'text-xl sm:text-3xl gap-0'
            : 'text-xl sm:text-3xl xl:text-4xl gap-1'
        }`}
      >
        {digits.map((digit, index) => (
          <span
            key={index}
            className={
              compact
                ? 'inline-flex items-center justify-center'
                : 'relative inline-flex items-center justify-center rounded-lg border border-white/[0.1] bg-[#0e0e11]/95 px-1.5 py-2 sm:px-2.5 sm:py-2.5 xl:px-3 xl:py-3 shadow-[inset_0_1px_0_rgba(230,201,104,0.14),0_8px_20px_-10px_rgba(0,0,0,0.85)]'
            }
          >
            {!compact && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#09090b]/70 z-10"
              />
            )}
            <RollingDigit value={digit} />
          </span>
        ))}
      </div>
      <span className="mt-2.5 text-[11px] sm:text-xs text-[#a1a1aa] tracking-wide">{label}</span>
    </div>
  );
}

export function RollingCountdown({ targetIso, compact = false }: RollingCountdownProps) {
  const [parts, setParts] = useState(() => getCountdownParts(targetIso));

  useEffect(() => {
    const update = () => setParts(getCountdownParts(targetIso));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [targetIso]);

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={`${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds remaining`}
      className={`flex items-start w-full max-w-full ${
        compact
          ? 'justify-between sm:justify-start gap-2 sm:gap-4'
          : 'justify-between sm:justify-start gap-1.5 sm:gap-3 xl:gap-4'
      }`}
    >
      <TimeBlock value={parts.days} label="Days" compact={compact} />
      <span className={`font-mono-tabular text-zinc-600 leading-none ${compact ? 'text-lg sm:text-2xl pt-0.5' : 'text-lg sm:text-2xl xl:text-3xl pt-2 sm:pt-2.5'}`} aria-hidden="true">:</span>
      <TimeBlock value={parts.hours} label="Hours" compact={compact} />
      <span className={`font-mono-tabular text-zinc-600 leading-none ${compact ? 'text-lg sm:text-2xl pt-0.5' : 'text-lg sm:text-2xl xl:text-3xl pt-2 sm:pt-2.5'}`} aria-hidden="true">:</span>
      <TimeBlock value={parts.minutes} label="Minutes" compact={compact} />
      <span className={`font-mono-tabular text-zinc-600 leading-none ${compact ? 'text-lg sm:text-2xl pt-0.5' : 'text-lg sm:text-2xl xl:text-3xl pt-2 sm:pt-2.5'}`} aria-hidden="true">:</span>
      <TimeBlock value={parts.seconds} label="Seconds" compact={compact} />
    </div>
  );
}
