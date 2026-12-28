import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface ParallaxStageProps {
  children: ReactNode;
  className?: string;
  offset?: number;
}

/**
 * Smooth scroll-linked vertical parallax wrapper for atmospheric macro imagery.
 */
export function ParallaxStage({
  children,
  className = '',
  offset = 34,
}: ParallaxStageProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], [-offset, offset]);

  const hasPosition = /\b(absolute|fixed|sticky|relative)\b/.test(className);

  return (
    <div
      ref={ref}
      className={`${hasPosition ? '' : 'relative'} overflow-hidden ${className}`.trim()}
    >
      <motion.div style={{ y }} className="w-full h-[112%] -mt-[6%]">
        {children}
      </motion.div>
    </div>
  );
}
