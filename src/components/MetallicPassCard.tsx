import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { ASSET_PATHS } from '../config/contracts';
import type { MembershipTierId } from '../types';
import { shortenAddress } from '../utils/wardLogic';

interface MetallicPassCardProps {
  tierId?: MembershipTierId;
  tierName: string;
  priceLabel: string;
  walletAddress?: string;
  cohortJoined: number;
  cohortCap: number;
  active?: boolean;
}

const TIER_ARTWORK: Record<MembershipTierId, string> = {
  pro: ASSET_PATHS.tierProSlate,
  founding: ASSET_PATHS.passTitanium,
  desk: ASSET_PATHS.tierDeskEmerald,
};

export function MetallicPassCard({
  tierId = 'founding',
  tierName,
  priceLabel,
  walletAddress,
  cohortJoined,
  cohortCap,
  active = false,
}: MetallicPassCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const textureSrc = TIER_ARTWORK[tierId];
  const imageError = failedSrc === textureSrc;

  const mouseX = useMotionValue(0.5);
  const mouseY = useMotionValue(0.5);

  const smoothX = useSpring(mouseX, { stiffness: 180, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 180, damping: 22 });

  const rotateX = useTransform(smoothY, [0, 1], [8, -8]);
  const rotateY = useTransform(smoothX, [0, 1], [-10, 10]);

  const accentGlow =
    tierId === 'desk'
      ? 'rgba(16,185,129,0.24)'
      : tierId === 'pro'
      ? 'rgba(228,228,231,0.18)'
      : 'rgba(212,175,55,0.28)';

  const sheenBackground = useTransform(
    [smoothX, smoothY],
    ([x, y]: number[]) =>
      `radial-gradient(420px circle at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, ${accentGlow}, rgba(255,255,255,0.03) 40%, transparent 72%)`
  );

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouseX.set((event.clientX - rect.left) / rect.width);
    mouseY.set((event.clientY - rect.top) / rect.height);
  };

  const handleMouseLeave = () => {
    mouseX.set(0.5);
    mouseY.set(0.5);
  };

  return (
    <div style={{ perspective: 1100 }} className="w-full">
      <motion.div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative aspect-[1.6/1] w-full overflow-hidden rounded-xl border border-[#d4af37]/35 bg-[#111114] p-6 sm:p-7 flex flex-col justify-between select-none shadow-[0_28px_70px_-24px_rgba(9,9,11,0.95),inset_0_1px_0_rgba(230,201,104,0.18)]"
      >
        {!imageError ? (
          <img
            key={textureSrc}
            src={textureSrc}
            alt={`${tierName} glass pass artwork`}
            referrerPolicy="no-referrer"
            onError={() => setFailedSrc(textureSrc)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-60 transition-opacity duration-300"
          />
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#1f1c16] via-[#111114] to-[#09090b]"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090b]/90 via-[#09090b]/48 to-[#09090b]/30"
        />

        <motion.div
          aria-hidden="true"
          style={{ background: sheenBackground }}
          className="pointer-events-none absolute inset-0"
        />

        <div className="relative z-10 flex items-start justify-between gap-4">
          <div>
            <p className="font-display text-sm font-bold tracking-[0.18em] text-[#f4f4f5]">
              WARD
            </p>
            <p className="mt-1 text-xs text-[#a1a1aa]">
              {active ? 'Membership Active' : 'Season 01 Pass'}
              <span aria-hidden="true"> · </span>
              {cohortJoined}/{cohortCap} seats
            </p>
          </div>
          <ShieldCheck
            className={`h-5 w-5 ${active ? 'text-emerald-400' : 'text-[#d4af37]'}`}
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 flex items-end justify-between gap-4">
          <div>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              {tierName}
            </h3>
            <p className="mt-1 font-mono-tabular text-xs text-[#d4d4d8]">
              {walletAddress ? shortenAddress(walletAddress) : 'Awaiting wallet signature'}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono-tabular text-lg sm:text-xl font-semibold text-[#e6c968]">
              {priceLabel}
            </p>
            <p className="text-[11px] text-[#a1a1aa]">Exact-amount approval</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
