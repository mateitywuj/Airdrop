import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CampaignCard } from './CampaignCard';
import { CampaignCardSkeleton } from './LuxuryMotion';
import { filterAndSortCampaigns, getCampaignStatusLabel } from '../utils/wardLogic';
import type {
  AirdropCampaign,
  CampaignCategory,
  CampaignStatus,
  ChainId,
  RewardType,
} from '../types';

interface ExplorerViewProps {
  campaigns: AirdropCampaign[];
  savedCampaignIds: string[];
  onToggleSave: (campaignId: string) => void;
  onOpenCampaign: (campaignId: string) => void;
  loading?: boolean;
}

const CATEGORIES: Array<CampaignCategory | 'all'> = [
  'all',
  'DeFi',
  'Gaming',
  'Infrastructure',
  'Layer 2',
  'Testnet',
  'NFT',
  'Security',
];

const STATUSES: Array<CampaignStatus | 'all'> = [
  'all',
  'claim_live',
  'ongoing',
  'upcoming',
  'potential',
  'ended',
];

const REWARD_TYPES: Array<RewardType | 'all'> = [
  'all',
  'Token',
  'Points',
  'NFT',
  'Stablecoin',
];

export function ExplorerView({
  campaigns,
  savedCampaignIds,
  onToggleSave,
  onOpenCampaign,
  loading = false,
}: ExplorerViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CampaignCategory | 'all'>('all');
  const [chainId, setChainId] = useState<ChainId | 'all'>('all');
  const [status, setStatus] = useState<CampaignStatus | 'all'>('all');
  const [rewardType, setRewardType] = useState<RewardType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'recent' | 'name'>('featured');

  const filtered = useMemo(
    () =>
      filterAndSortCampaigns(campaigns, {
        query,
        category,
        chainId,
        status,
        rewardType,
        sortBy,
      }),
    [campaigns, query, category, chainId, status, rewardType, sortBy]
  );

  const hasFilters =
    query.trim() !== '' ||
    category !== 'all' ||
    chainId !== 'all' ||
    status !== 'all' ||
    rewardType !== 'all';

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setChainId('all');
    setStatus('all');
    setRewardType('all');
    setSortBy('featured');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="pb-8 border-b border-white/[0.08]"
      >
        <p className="text-xs font-mono-tabular uppercase tracking-[0.18em] text-[#d4af37] mb-2">
          Discovery Directory
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f4f4f5] tracking-tight">
          Airdrop Explorer
        </h1>
        <p className="text-sm sm:text-base text-[#a1a1aa] mt-2 max-w-2xl">
          Search verified campaigns, filter by network, reward type, or status, and save opportunities straight to your synced watchlist.
        </p>
      </motion.div>

      {/* Search & Controls */}
      <div className="py-6 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#a1a1aa]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects, tickers, categories, or reward types..."
              aria-label="Search airdrop campaigns"
              className="w-full rounded-lg border border-white/[0.08] bg-[#111114] pl-10 pr-4 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#d4af37] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <select
              value={chainId}
              onChange={(e) => setChainId(e.target.value as ChainId | 'all')}
              aria-label="Filter by network"
              className="rounded-lg border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-xs text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
            >
              <option value="all">All Networks</option>
              <option value="base">Base</option>
              <option value="ethereum">Ethereum</option>
              <option value="arbitrum">Arbitrum</option>
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as CampaignStatus | 'all')}
              aria-label="Filter by status"
              className="rounded-lg border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-xs text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'all' ? 'All Statuses' : getCampaignStatusLabel(s)}
                </option>
              ))}
            </select>

            <select
              value={rewardType}
              onChange={(e) => setRewardType(e.target.value as RewardType | 'all')}
              aria-label="Filter by reward type"
              className="rounded-lg border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-xs text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
            >
              {REWARD_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt === 'all' ? 'All Rewards' : rt}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'featured' | 'recent' | 'name')}
              aria-label="Sort campaigns"
              className="rounded-lg border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-xs text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
            >
              <option value="featured">Sort: Featured</option>
              <option value="recent">Sort: Recently Added</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>
        </div>

        {/* Category row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  category === cat
                    ? 'border-[#d4af37]/60 bg-[#d4af37]/18 text-[#f4f4f5]'
                    : 'border-white/[0.08] bg-[#111114] text-[#a1a1aa] hover:text-[#f4f4f5] hover:border-white/[0.18]'
                }`}
              >
                {cat === 'all' ? 'All Categories' : cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#a1a1aa]">
            <span className="inline-flex items-center gap-1.5 font-mono-tabular">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#d4af37]" />
              {filtered.length} result{filtered.length === 1 ? '' : 's'}
            </span>
            {hasFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-[#e6c968] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <CampaignCardSkeleton key={idx} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-12 text-center mt-4">
          <p className="font-display text-lg font-semibold text-[#f4f4f5]">
            No campaigns match your filters
          </p>
          <p className="text-sm text-[#a1a1aa] mt-1">
            Try clearing one of your active filters or searching a broader keyword.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-5 py-2.5 rounded-lg bg-[#d4af37] hover:bg-[#e6c968] text-sm font-medium text-[#09090b] cursor-pointer"
          >
            Show All Campaigns
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-2">
          {filtered.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              saved={savedCampaignIds.includes(campaign.id)}
              onToggleSave={onToggleSave}
              onOpen={onOpenCampaign}
            />
          ))}
        </div>
      )}
    </div>
  );
}
