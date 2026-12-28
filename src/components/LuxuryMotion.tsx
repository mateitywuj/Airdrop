import { useRef, type ReactNode } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';

interface VaultRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

/**
 * Scroll-triggered architectural section reveal with luxury damped easing.
 */
export function VaultReveal({
  children,
  className = '',
  delay = 0,
  y = 22,
}: VaultRevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.62, delay, ease: [0.19, 1, 0.22, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface SpecularTiltCardProps {
  children: ReactNode;
  className?: string;
  intensity?: number;
}

/**
 * Interactive 3D perspective card with smooth spring tilt and dynamic
 * warm champagne-gold radial specular highlight tracking pointer position.
 */
export function SpecularTiltCard({
  children,
  className = '',
  intensity = 5.5,
}: SpecularTiltCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const hovered = useMotionValue(0);

  const sx = useSpring(mx, { stiffness: 220, damping: 26 });
  const sy = useSpring(my, { stiffness: 220, damping: 26 });
  const so = useSpring(hovered, { stiffness: 240, damping: 28 });

  const rotateX = useTransform(sy, [0, 1], [intensity, -intensity]);
  const rotateY = useTransform(sx, [0, 1], [-intensity, intensity]);
  const glow = useTransform(
    [sx, sy],
    ([x, y]: number[]) =>
      `radial-gradient(360px circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, rgba(230,201,104,0.16), transparent 62%)`
  );

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    mx.set((e.clientX - rect.left) / rect.width);
    my.set((e.clientY - rect.top) / rect.height);
    hovered.set(1);
  };

  const onLeave = () => {
    mx.set(0.5);
    my.set(0.5);
    hovered.set(0);
  };

  return (
    <div style={{ perspective: 1000 }} className="h-full">
      <motion.div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        className={`relative h-full ${className}`}
      >
        <motion.div
          aria-hidden="true"
          style={{ background: glow, opacity: so }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] z-10"
        />
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Refined obsidian & champagne-gold shimmer loading skeleton for campaign grids.
 */
export function CampaignCardSkeleton() {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#121216] overflow-hidden">
      <div className="aspect-[16/9] animate-skeleton" />
      <div className="p-5 space-y-3">
        <div className="h-5 w-2/3 rounded animate-skeleton" />
        <div className="h-3 w-1/3 rounded animate-skeleton" />
        <div className="space-y-1.5 pt-1">
          <div className="h-3.5 w-full rounded animate-skeleton" />
          <div className="h-3.5 w-4/5 rounded animate-skeleton" />
        </div>
        <div className="pt-3 border-t border-white/[0.06] flex justify-between">
          <div className="h-3.5 w-1/3 rounded animate-skeleton" />
          <div className="h-3.5 w-1/4 rounded animate-skeleton" />
        </div>
        <div className="h-10 w-full rounded-lg animate-skeleton mt-2" />
      </div>
    </div>
  );
}
