import React from 'react';

const MOTES = [
  { left: '8%', bottom: '6%', size: 2, duration: '17s', delay: '0s', color: 'rgba(230,201,104,0.46)' },
  { left: '19%', bottom: '18%', size: 2.5, duration: '21s', delay: '3s', color: 'rgba(212,175,55,0.34)' },
  { left: '34%', bottom: '10%', size: 1.8, duration: '16s', delay: '1.5s', color: 'rgba(245,226,164,0.42)' },
  { left: '51%', bottom: '22%', size: 2.2, duration: '20s', delay: '5s', color: 'rgba(212,175,55,0.36)' },
  { left: '68%', bottom: '8%', size: 2, duration: '18s', delay: '2s', color: 'rgba(244,244,245,0.24)' },
  { left: '82%', bottom: '20%', size: 2.5, duration: '22s', delay: '4s', color: 'rgba(230,201,104,0.38)' },
  { left: '93%', bottom: '14%', size: 1.8, duration: '19s', delay: '6s', color: 'rgba(212,175,55,0.32)' },
];

export function VaultAtmosphere() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
      aria-hidden="true"
    >
      {/* Top-left warm champagne caustic glow */}
      <div
        className="absolute -top-56 left-[-10%] w-[680px] h-[680px] rounded-full blur-[150px] animate-ambient-drift"
        style={{
          background:
            'radial-gradient(circle, rgba(212,175,55,0.16) 0%, rgba(143,108,27,0.06) 45%, transparent 72%)',
        }}
      />
      {/* Mid-right cool obsidian-silver counterbalance rim */}
      <div
        className="absolute top-[20%] right-[-12%] w-[560px] h-[560px] rounded-full blur-[145px] animate-ambient-drift"
        style={{
          background:
            'radial-gradient(circle, rgba(212,175,55,0.1) 0%, rgba(161,161,170,0.05) 45%, transparent 72%)',
          animationDelay: '6s',
        }}
      />
      {/* Bottom ambient depth pool */}
      <div
        className="absolute -bottom-48 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full blur-[160px]"
        style={{
          background: 'radial-gradient(ellipse, rgba(212,175,55,0.07) 0%, transparent 70%)',
        }}
      />
      {/* Subtle architectural hairline coordinate grid */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(230,201,104,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(230,201,104,0.45) 1px, transparent 1px)',
          backgroundSize: '96px 96px',
          maskImage: 'radial-gradient(ellipse 85% 70% at 50% 20%, black 20%, transparent 90%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 70% at 50% 20%, black 20%, transparent 90%)',
        }}
      />
      {/* Rising champagne dust motes */}
      {MOTES.map((mote, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-mote-rise"
          style={
            {
              left: mote.left,
              bottom: mote.bottom,
              width: mote.size,
              height: mote.size,
              backgroundColor: mote.color,
              boxShadow: `0 0 ${mote.size * 3}px ${mote.color}`,
              '--mote-duration': mote.duration,
              '--mote-delay': mote.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
