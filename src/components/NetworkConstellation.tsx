import React from 'react';
import { motion } from 'framer-motion';

const NODES = [
  { id: 'base', label: 'Base', chainId: '8453', x: 18, y: 54 },
  { id: 'ethereum', label: 'Ethereum', chainId: '1', x: 50, y: 34 },
  { id: 'arbitrum', label: 'Arbitrum', chainId: '42161', x: 82, y: 56 },
];

/**
 * Animated SVG constellation connecting Base, Ethereum, and Arbitrum with
 * slow traveling champagne-gold signal pulses and gentle concentric halos.
 */
export function NetworkConstellation({ className = '' }: { className?: string }) {
  return (
    <div
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 72"
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full overflow-visible"
      >
        <defs>
          <linearGradient id="ward-const-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(212,175,55,0.12)" />
            <stop offset="50%" stopColor="rgba(243,220,146,0.72)" />
            <stop offset="100%" stopColor="rgba(212,175,55,0.12)" />
          </linearGradient>
          <radialGradient id="ward-node-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(247,230,176,0.9)" />
            <stop offset="45%" stopColor="rgba(212,175,55,0.35)" />
            <stop offset="100%" stopColor="rgba(212,175,55,0)" />
          </radialGradient>
        </defs>

        {/* Faint curved architectural orbit arcs */}
        <path
          d="M 18 54 Q 50 10 82 56"
          fill="none"
          stroke="url(#ward-const-line)"
          strokeWidth="0.35"
          strokeDasharray="1.2 1.2"
        />
        <path
          d="M 18 54 Q 34 38 50 34"
          fill="none"
          stroke="url(#ward-const-line)"
          strokeWidth="0.45"
        />
        <path
          d="M 50 34 Q 66 38 82 56"
          fill="none"
          stroke="url(#ward-const-line)"
          strokeWidth="0.45"
        />

        {/* Traveling gold signal pulses along links */}
        <motion.path
          d="M 18 54 Q 34 38 50 34"
          fill="none"
          stroke="#f5e2a4"
          strokeWidth="0.7"
          strokeLinecap="round"
          strokeDasharray="6 36"
          animate={{ strokeDashoffset: [42, 0] }}
          transition={{ duration: 3.8, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M 50 34 Q 66 38 82 56"
          fill="none"
          stroke="#f5e2a4"
          strokeWidth="0.7"
          strokeLinecap="round"
          strokeDasharray="6 36"
          animate={{ strokeDashoffset: [42, 0] }}
          transition={{ duration: 4.4, delay: 0.9, repeat: Infinity, ease: 'linear' }}
        />
        <motion.path
          d="M 18 54 Q 50 10 82 56"
          fill="none"
          stroke="#e6c968"
          strokeWidth="0.45"
          strokeLinecap="round"
          strokeDasharray="5 65"
          animate={{ strokeDashoffset: [70, 0] }}
          transition={{ duration: 6.2, delay: 0.3, repeat: Infinity, ease: 'linear' }}
        />

        {/* Glowing node halos */}
        {NODES.map((n, idx) => (
          <g key={n.id}>
            <circle cx={n.x} cy={n.y} r="6.5" fill="url(#ward-node-glow)" opacity="0.55" />
            <motion.circle
              cx={n.x}
              cy={n.y}
              r="2.8"
              fill="none"
              stroke="rgba(230,201,104,0.65)"
              strokeWidth="0.3"
              animate={{ r: [2.4, 6.2], opacity: [0.75, 0] }}
              transition={{ duration: 3.4, delay: idx * 0.9, repeat: Infinity, ease: 'easeOut' }}
            />
            <circle cx={n.x} cy={n.y} r="1.4" fill="#f7e6b0" />
            <circle cx={n.x} cy={n.y} r="0.6" fill="#09090b" />
          </g>
        ))}
      </svg>
    </div>
  );
}
