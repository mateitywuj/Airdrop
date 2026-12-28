import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ClaimBurstProps {
  active?: boolean;
  triggerKey?: number;
  onComplete?: () => void;
}

export function ClaimBurst({ active, triggerKey = 0, onComplete }: ClaimBurstProps) {
  const [burstOpen, setBurstOpen] = useState(false);

  useEffect(() => {
    if (triggerKey > 0) {
      setBurstOpen(true);
      const timer = window.setTimeout(() => {
        setBurstOpen(false);
        onComplete?.();
      }, 900);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [triggerKey, onComplete]);

  const show = active !== undefined ? active : burstOpen;

  const particles = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const angle = (i / 18) * Math.PI * 2;
        const distance = 68 + (i % 3) * 28;
        return {
          id: i,
          x: Math.cos(angle) * distance,
          y: Math.sin(angle) * distance,
          color: i % 2 === 0 ? '#d4af37' : i % 3 === 0 ? '#f0d77b' : '#34d399',
          size: i % 3 === 0 ? 6 : 4,
        };
      }),
    []
  );

  return (
    <AnimatePresence onExitComplete={active !== undefined ? onComplete : undefined}>
      {show && (
        <div
          key={triggerKey}
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
          aria-hidden="true"
        >
          <motion.div
            initial={{ scale: 0.4, opacity: 0.7 }}
            animate={{ scale: 2.3, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="w-24 h-24 rounded-full border border-[#d4af37]"
          />
          {particles.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
              animate={{ x: p.x, y: p.y, scale: 0.2, opacity: 0 }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              className="absolute rounded-full"
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
            />
          ))}
        </div>
      )}
    </AnimatePresence>
  );
}
