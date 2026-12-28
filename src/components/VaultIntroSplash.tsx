import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ASSET_PATHS } from '../config/contracts';

const SESSION_KEY = 'ward_intro_seen_v1';

/**
 * Brief cinematic landing-page entrance: WARD gold medallion emerges from obsidian
 * darkness through a metallic light sweep before parting into the 3D hero stage.
 * Plays once per browser session, respects reduced-motion, and is tap-to-skip.
 */
export function VaultIntroSplash() {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return false;
    try {
      return !window.sessionStorage.getItem(SESSION_KEY);
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // Ignore storage errors
    }
    const timer = window.setTimeout(() => setVisible(false), 1650);
    return () => window.clearTimeout(timer);
  }, [visible]);

  const dismiss = () => setVisible(false);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="presentation"
          onClick={dismiss}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.65, ease: [0.19, 1, 0.22, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#060608] cursor-pointer overflow-hidden"
        >
          {/* Ambient radial champagne bloom */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.65 }}
            animate={{ opacity: 1, scale: 1.15 }}
            transition={{ duration: 1.25, ease: [0.19, 1, 0.22, 1] }}
            className="pointer-events-none absolute h-[420px] w-[420px] rounded-full blur-[120px]"
            style={{
              background:
                'radial-gradient(circle, rgba(212,175,55,0.28) 0%, rgba(143,108,27,0.08) 45%, transparent 72%)',
            }}
          />

          {/* Metallic Medallion Emergence */}
          <motion.div
            initial={{ opacity: 0, scale: 0.82, rotateY: -22 }}
            animate={{ opacity: 1, scale: 1, rotateY: 0 }}
            transition={{ duration: 0.85, ease: [0.19, 1, 0.22, 1] }}
            style={{ perspective: 800 }}
            className="relative"
          >
            <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-full overflow-hidden border border-[#d4af37]/70 shadow-[0_0_60px_-8px_rgba(212,175,55,0.65),inset_0_1px_1px_rgba(255,240,190,0.45)] bg-[#09090b]">
              <img
                src={ASSET_PATHS.medallion}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover scale-110"
              />
              {/* Diagonal metallic gold reflection sweep */}
              <motion.span
                aria-hidden="true"
                initial={{ x: '-140%' }}
                animate={{ x: '220%' }}
                transition={{ duration: 1.05, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 w-1/2 skew-x-[-24deg]"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(255,243,200,0.58) 50%, transparent 100%)',
                }}
              />
            </div>

            {/* Subtle expanding gold ring pulse */}
            <motion.span
              aria-hidden="true"
              initial={{ opacity: 0.65, scale: 0.92 }}
              animate={{ opacity: 0, scale: 1.65 }}
              transition={{ duration: 1.2, delay: 0.2, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 rounded-full border border-[#e6c968]/65"
            />
          </motion.div>

          {/* Wordmark Reveal */}
          <motion.div
            initial={{ opacity: 0, y: 12, letterSpacing: '0.52em' }}
            animate={{ opacity: 1, y: 0, letterSpacing: '0.38em' }}
            transition={{ duration: 0.8, delay: 0.28, ease: [0.19, 1, 0.22, 1] }}
            className="mt-7 font-display text-2xl sm:text-3xl font-bold ward-gradient-text pl-[0.38em]"
          >
            WARD
          </motion.div>

          {/* Hairline expanding gold rule */}
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={{ scaleX: 1, opacity: 1 }}
            transition={{ duration: 0.75, delay: 0.42, ease: [0.19, 1, 0.22, 1] }}
            className="mt-4 h-px w-36 bg-gradient-to-r from-transparent via-[#d4af37]/80 to-transparent"
          />

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.62 }}
            className="mt-3 text-[11px] font-mono-tabular uppercase tracking-[0.28em] text-[#a1a1aa]"
          >
            Private Vault · Mainnet
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
