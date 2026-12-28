import { useEffect, useRef } from 'react';

interface MoltenGoldCanvasProps {
  className?: string;
  opacity?: number;
}

/**
 * Calm, ultra-dark ambient HTML5 canvas evoking slow molten champagne-gold
 * light caustics rippling behind matte obsidian surfaces. Zero WebGL cost.
 */
export function MoltenGoldCanvas({ className = '', opacity = 0.45 }: MoltenGoldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = Math.max(parent.clientWidth, 240);
      height = Math.max(parent.clientHeight, 160);
      const scale = 0.5; // Soft caustic blur looks richer at half resolution and costs 4x less
      canvas.width = Math.floor(width * scale);
      canvas.height = Math.floor(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const blobs = [
      { ax: 0.22, ay: 0.38, rx: 0.14, ry: 0.16, sp: 0.22, r: 220, col: [212, 175, 55], a: 0.26 },
      { ax: 0.72, ay: 0.55, rx: 0.16, ry: 0.14, sp: 0.18, r: 240, col: [243, 220, 146], a: 0.2 },
      { ax: 0.5, ay: 0.25, rx: 0.18, ry: 0.12, sp: 0.15, r: 200, col: [168, 125, 28], a: 0.22 },
    ];

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) * 0.001;
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      for (const b of blobs) {
        const cx = (b.ax + Math.sin(t * b.sp) * b.rx) * width;
        const cy = (b.ay + Math.cos(t * b.sp * 0.85) * b.ry) * height;
        const radius = Math.min(Math.max(b.r, width * 0.28), 360);
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(0, `rgba(${b.col[0]}, ${b.col[1]}, ${b.col[2]}, ${b.a})`);
        grad.addColorStop(0.55, `rgba(${b.col[0]}, ${b.col[1]}, ${b.col[2]}, ${(b.a * 0.25).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw(start);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ opacity }}
      className={`pointer-events-none absolute inset-0 w-full h-full ${className}`}
    />
  );
}
