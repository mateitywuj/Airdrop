import { motion } from 'framer-motion';
import { ArrowRight, Bookmark, CheckCircle2, Clock } from 'lucide-react';
import { SUPPORTED_CHAINS } from '../config/contracts';
import { getCampaignStatusLabel } from '../utils/wardLogic';
import { SpecularTiltCard } from './LuxuryMotion';
import type { AirdropCampaign, CampaignStatus } from '../types';

interface CampaignCardProps {
  campaign: AirdropCampaign;
  saved: boolean;
  onToggleSave: (campaignId: string) => void;
  onOpen: (campaignId: string) => void;
}

const STATUS_STYLE: Record<CampaignStatus, string> = {
  claim_live: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 shadow-[0_0_16px_-6px_rgba(16,185,129,0.5)]',
  ongoing: 'border-[#d4af37]/45 bg-[#d4af37]/15 text-[#f3dc92]',
  upcoming: 'border-zinc-400/30 bg-zinc-500/15 text-zinc-200',
  potential: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
  ended: 'border-white/[0.1] bg-[#09090b]/85 text-[#a1a1aa]',
};

export function CampaignCard({
  campaign,
  saved,
  onToggleSave,
  onOpen,
}: CampaignCardProps) {
  const chainName = SUPPORTED_CHAINS[campaign.chainId].name;

  return (
    <SpecularTiltCard intensity={4.2} className="rounded-xl">
      <motion.article
        whileHover={{ y: -4 }}
        transition={{ duration: 0.28, ease: [0.19, 1, 0.22, 1] }}
        className="group relative flex flex-col h-full rounded-xl ward-obsidian-card hover:border-[#d4af37]/50 hover:shadow-[0_28px_64px_-28px_rgba(212,175,55,0.32)] transition-all duration-300 overflow-hidden"
      >
        {/* Top metallic gold illumination edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#d4af37]/0 to-transparent group-hover:via-[#f3dc92]/85 transition-all duration-500 z-20"
        />

        {/* Artwork header */}
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0e0e11]">
          <img
            src={campaign.imageUrl}
            alt={campaign.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#131317] via-[#131317]/30 to-transparent"
          />

          {/* Status badge top-left & tactile bookmark top-right */}
          <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 z-20">
            <span
              className={`px-2.5 py-1 rounded-md border text-[11px] font-medium tracking-wide backdrop-blur-md ${STATUS_STYLE[campaign.status]}`}
            >
              {getCampaignStatusLabel(campaign.status)}
            </span>
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(campaign.id);
              }}
              aria-label={saved ? `Remove ${campaign.name} from watchlist` : `Save ${campaign.name}`}
              className={`p-2 rounded-lg border backdrop-blur-md transition-colors cursor-pointer ${
                saved
                  ? 'border-[#e6c968]/70 bg-[#d4af37]/25 text-[#f7e6b0] shadow-[0_0_16px_-4px_rgba(212,175,55,0.6)]'
                  : 'border-white/15 bg-[#09090b]/70 text-[#d4d4d8] hover:border-[#d4af37]/45 hover:text-[#f3dc92]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
            </motion.button>
          </div>

          {/* Network + category meta */}
          <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-[11px] text-[#e4e4e7] z-10">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d4af37]/80" aria-hidden="true" />
              {chainName}
            </span>
            <span className="text-[#a1a1aa] uppercase tracking-[0.1em] text-[10px] font-mono-tabular">
              {campaign.category}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex flex-col flex-1 p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-[#f4f4f5] truncate flex items-center gap-1.5 group-hover:text-white transition-colors">
                <span>{campaign.name}</span>
                {campaign.verified && (
                  <CheckCircle2
                    className="w-4 h-4 text-[#d4af37] shrink-0"
                    aria-label="Verified project"
                  />
                )}
              </h3>
              <p className="text-xs font-mono-tabular text-[#a1a1aa] mt-0.5 tracking-wide">
                {campaign.ticker} · {campaign.rewardType}
              </p>
            </div>
          </div>

          <p className="text-sm text-[#a1a1aa] leading-relaxed mt-3 line-clamp-2 flex-1">
            {campaign.shortDescription}
          </p>

          <div className="mt-4 pt-3.5 border-t border-white/[0.07] flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-[#f3dc92] truncate">
              {campaign.rewardSummary}
            </span>
            <span className="inline-flex items-center gap-1 text-[#a1a1aa] shrink-0">
              <Clock className="w-3.5 h-3.5 text-[#d4af37]/75" />
              {campaign.deadlineLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpen(campaign.id)}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.1] bg-[#0e0e11] group-hover:border-[#d4af37]/55 group-hover:bg-[#d4af37]/14 group-hover:text-[#f5e2a4] text-sm font-medium text-[#f4f4f5] transition-all duration-300 active:scale-[0.985] cursor-pointer relative z-20"
          >
            View Details
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        </div>
      </motion.article>
    </SpecularTiltCard>
  );
}
