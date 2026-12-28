import type {
  AirdropCampaign,
  CalendarEvent,
  CalendarEventType,
  CampaignCategory,
  CampaignStatus,
  ChainId,
  MembershipTierId,
  PaymentAsset,
  RevenueLedgerEntry,
  RewardType,
  TokenApproval,
} from '../types';

export interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  expired: boolean;
  totalMsRemaining: number;
}

export function padTwo(value: number): string {
  const safe = Math.max(0, Math.floor(value));
  return safe < 10 ? `0${safe}` : String(safe);
}

export function getCountdownParts(targetIso: string, nowMs: number = Date.now()): CountdownParts {
  const targetMs = new Date(targetIso).getTime();
  const diff = Number.isFinite(targetMs) ? targetMs - nowMs : 0;

  if (diff <= 0) {
    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      expired: true,
      totalMsRemaining: 0,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days: padTwo(days),
    hours: padTwo(hours),
    minutes: padTwo(minutes),
    seconds: padTwo(seconds),
    expired: false,
    totalMsRemaining: diff,
  };
}

export function shortenAddress(address: string): string {
  if (!address || address.length < 10) return address || 'Not connected';
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function computeSecurityScore(approvals: TokenApproval[]): {
  score: number;
  grade: 'Strong' | 'Caution' | 'Exposed';
  activeCount: number;
  highRiskCount: number;
  exposureUsd: number;
} {
  const active = approvals.filter((item) => !item.revoked);
  const highRisk = active.filter((item) => item.risk === 'high');
  const mediumRisk = active.filter((item) => item.risk === 'medium');
  const lowRisk = active.filter((item) => item.risk === 'low');

  const penalty = highRisk.length * 22 + mediumRisk.length * 10 + lowRisk.length * 3;
  const score = Math.max(12, Math.min(100, 100 - penalty));
  const exposureUsd = active.reduce((sum, item) => sum + item.estimatedExposureUsd, 0);

  let grade: 'Strong' | 'Caution' | 'Exposed' = 'Strong';
  if (score < 55) grade = 'Exposed';
  else if (score < 82) grade = 'Caution';

  return {
    score,
    grade,
    activeCount: active.length,
    highRiskCount: highRisk.length,
    exposureUsd,
  };
}

export function applyApprovalRevoke(
  approvals: TokenApproval[],
  approvalId: string
): TokenApproval[] {
  return approvals.map((item) =>
    item.id === approvalId
      ? {
          ...item,
          revoked: true,
          estimatedExposureUsd: 0,
          allowanceLabel: '0.00 (Revoked)',
          isUnlimited: false,
        }
      : item
  );
}

export function computeCohortProgress(joined: number, cap: number): {
  percent: number;
  remaining: number;
  isFull: boolean;
} {
  const safeCap = Math.max(1, cap);
  const safeJoined = Math.max(0, Math.min(joined, safeCap));
  const percent = Number(((safeJoined / safeCap) * 100).toFixed(1));
  const remaining = Math.max(0, safeCap - safeJoined);

  return {
    percent,
    remaining,
    isFull: remaining === 0,
  };
}

export function formatExactApproval(priceUsd: number, tokenSymbol = 'USDC'): string {
  const formatted = priceUsd.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${tokenSymbol}`;
}

export interface FounderMetrics {
  totalRevenueUsd: number;
  membershipSalesCount: number;
  revenueByTier: Record<MembershipTierId, number>;
  countByTier: Record<MembershipTierId, number>;
  averageOrderUsd: number;
  progressToMilestonePct: number;
}

export function computeFounderMetrics(
  ledger: RevenueLedgerEntry[],
  revenueGoalUsd = 15000
): FounderMetrics {
  const membershipEntries = ledger.filter((entry) => entry.kind === 'membership');
  const totalRevenueUsd = membershipEntries.reduce((sum, entry) => sum + entry.amountUsd, 0);

  const revenueByTier: Record<MembershipTierId, number> = {
    pro: 0,
    founding: 0,
    desk: 0,
  };
  const countByTier: Record<MembershipTierId, number> = {
    pro: 0,
    founding: 0,
    desk: 0,
  };

  for (const entry of membershipEntries) {
    if (entry.tierId) {
      revenueByTier[entry.tierId] += entry.amountUsd;
      countByTier[entry.tierId] += 1;
    }
  }

  const membershipSalesCount = membershipEntries.length;
  const averageOrderUsd =
    membershipSalesCount > 0 ? Math.round(totalRevenueUsd / membershipSalesCount) : 0;
  const progressToMilestonePct = Math.min(
    100,
    Number(((totalRevenueUsd / Math.max(1, revenueGoalUsd)) * 100).toFixed(1))
  );

  return {
    totalRevenueUsd,
    membershipSalesCount,
    revenueByTier,
    countByTier,
    averageOrderUsd,
    progressToMilestonePct,
  };
}

export function generateDeterministicTxHash(seedInput: string): string {
  let hashA = 0x811c9dc5;
  let hashB = 0x01000193;
  for (let i = 0; i < seedInput.length; i += 1) {
    const code = seedInput.charCodeAt(i);
    hashA ^= code;
    hashA = Math.imul(hashA, 0x01000193) >>> 0;
    hashB ^= code + i;
    hashB = Math.imul(hashB, 0x85ebca6b) >>> 0;
  }
  const chunk = `${hashA.toString(16).padStart(8, '0')}${hashB.toString(16).padStart(8, '0')}`;
  return `0x${chunk.repeat(4).slice(0, 64)}`;
}

export function buildLedgerCsv(ledger: RevenueLedgerEntry[]): string {
  const header = ['Date', 'Type', 'Item', 'Wallet', 'Network', 'Amount (USD)', 'Tx Hash'].join(',');
  const rows = ledger.map((entry) =>
    [
      `"${entry.createdAt}"`,
      `"${entry.kind}"`,
      `"${entry.label.replace(/"/g, '""')}"`,
      `"${entry.walletAddress}"`,
      `"${entry.chainId}"`,
      entry.amountUsd.toFixed(2),
      `"${entry.txHash}"`,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}

export function formatNumber(value: number): string {
  return value.toLocaleString('en-US');
}

export function formatCurrency(value: number): string {
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export interface AssetQuote {
  asset: PaymentAsset;
  amount: number;
  formatted: string;
  isNative: boolean;
  rateNote: string;
}

export function computeAssetQuote(
  priceUsd: number,
  asset: PaymentAsset,
  ethPriceUsd = 3250
): AssetQuote {
  const safePrice = Math.max(0, priceUsd);
  if (asset === 'ETH') {
    const safeEth = Math.max(1, ethPriceUsd);
    const ethAmount = Number((safePrice / safeEth).toFixed(4));
    return {
      asset: 'ETH',
      amount: ethAmount,
      formatted: `${ethAmount.toFixed(4)} ETH`,
      isNative: true,
      rateNote: `1 ETH ≈ $${safeEth.toLocaleString('en-US')} preview rate`,
    };
  }
  const formatted = safePrice.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return {
    asset,
    amount: safePrice,
    formatted: `${formatted} ${asset}`,
    isNative: false,
    rateNote: `1 ${asset} = $1.00 exact-amount approval`,
  };
}

export interface MobileWalletDeepLink {
  id: 'metamask' | 'coinbase' | 'trust' | 'rainbow';
  name: string;
  subtitle: string;
  href: string;
  nativeSchemeHref: string;
  preferWalletConnectOnIos?: boolean;
}

export function buildMobileWalletLinks(rawUrl: string): MobileWalletDeepLink[] {
  const safeUrl = rawUrl || 'https://ward.app';
  const stripped = safeUrl.replace(/^https?:\/\//i, '');
  const encoded = encodeURIComponent(safeUrl);

  return [
    {
      id: 'trust',
      name: 'Trust Wallet',
      subtitle: 'Open in Trust app browser',
      href: `https://link.trustwallet.com/open_url?coin_id=60&url=${encoded}`,
      nativeSchemeHref: `https://link.trustwallet.com/open_url?coin_id=60&url=${encoded}`,
      preferWalletConnectOnIos: true,
    },
    {
      id: 'metamask',
      name: 'MetaMask',
      subtitle: 'Open inside MetaMask app',
      href: `https://metamask.app.link/dapp/${stripped}`,
      nativeSchemeHref: `metamask://dapp/${stripped}`,
    },
    {
      id: 'coinbase',
      name: 'Coinbase Wallet',
      subtitle: 'Launch Coinbase dApp view',
      href: `https://go.cb-w.com/dapp?cb_url=${encoded}`,
      nativeSchemeHref: `cbwallet://dapp?url=${encoded}`,
    },
    {
      id: 'rainbow',
      name: 'Rainbow',
      subtitle: 'Switch to Rainbow Mobile',
      href: `https://rnbwapp.com/dapp?url=${encoded}`,
      nativeSchemeHref: `rainbow://dapp?url=${encoded}`,
    },
  ];
}

export interface CampaignFilterOptions {
  query?: string;
  category?: CampaignCategory | 'all';
  chainId?: ChainId | 'all';
  status?: CampaignStatus | 'all';
  rewardType?: RewardType | 'all';
  sortBy?: 'featured' | 'recent' | 'name';
}

export function getCampaignStatusLabel(status: CampaignStatus): string {
  switch (status) {
    case 'claim_live':
      return 'Claim Live';
    case 'ongoing':
      return 'Ongoing';
    case 'upcoming':
      return 'Upcoming';
    case 'potential':
      return 'Potential';
    case 'ended':
      return 'Ended';
  }
}

export function filterAndSortCampaigns(
  campaigns: AirdropCampaign[],
  options: CampaignFilterOptions
): AirdropCampaign[] {
  const normalizedQuery = (options.query ?? '').trim().toLowerCase();
  const category = options.category ?? 'all';
  const chainId = options.chainId ?? 'all';
  const status = options.status ?? 'all';
  const rewardType = options.rewardType ?? 'all';
  const sortBy = options.sortBy ?? 'featured';

  const filtered = campaigns.filter((campaign) => {
    if (category !== 'all' && campaign.category !== category) return false;
    if (chainId !== 'all' && campaign.chainId !== chainId) return false;
    if (status !== 'all' && campaign.status !== status) return false;
    if (rewardType !== 'all' && campaign.rewardType !== rewardType) return false;
    if (normalizedQuery) {
      const hay = `${campaign.name} ${campaign.ticker} ${campaign.category} ${campaign.rewardType} ${campaign.shortDescription}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const statusWeight: Record<CampaignStatus, number> = {
    claim_live: 30,
    ongoing: 20,
    upcoming: 12,
    potential: 8,
    ended: 0,
  };

  return [...filtered].sort((a, b) => {
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    if (sortBy === 'recent') return a.addedDaysAgo - b.addedDaysAgo;
    const score = (c: AirdropCampaign) =>
      (c.isFlagship ? 1000 : 0) +
      (c.featured ? 100 : 0) +
      (statusWeight[c.status] ?? 0) -
      c.addedDaysAgo * 0.1;
    return score(b) - score(a);
  });
}

export function filterAndGroupCalendarEvents(
  events: CalendarEvent[],
  typeFilter: CalendarEventType | 'all' = 'all',
  chainFilter: ChainId | 'all' = 'all'
): Array<{ monthLabel: string; events: CalendarEvent[] }> {
  const filtered = events
    .filter((evt) => {
      if (typeFilter !== 'all' && evt.type !== typeFilter) return false;
      if (chainFilter !== 'all' && evt.chainId !== chainFilter) return false;
      return true;
    })
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso));

  const groups = new Map<string, CalendarEvent[]>();
  for (const evt of filtered) {
    const dt = new Date(`${evt.dateIso}T00:00:00Z`);
    const label = Number.isNaN(dt.getTime())
      ? 'Upcoming'
      : dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const existing = groups.get(label) || [];
    existing.push(evt);
    groups.set(label, existing);
  }

  return Array.from(groups.entries()).map(([monthLabel, list]) => ({
    monthLabel,
    events: list,
  }));
}

export function computeCampaignTaskProgress(
  completedIds: string[] | undefined,
  totalTasks: number
): { completed: number; total: number; percent: number; isComplete: boolean } {
  const safeTotal = Math.max(0, totalTasks);
  const completed = Math.min(safeTotal, (completedIds ?? []).length);
  const percent = safeTotal > 0 ? Math.round((completed / safeTotal) * 100) : 0;
  return {
    completed,
    total: safeTotal,
    percent,
    isComplete: safeTotal > 0 && completed === safeTotal,
  };
}

export function isValidNewsletterEmail(raw: string): boolean {
  const trimmed = raw.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export function validateReportDetails(raw: string): { valid: boolean; error?: string } {
  const trimmed = raw.trim();
  if (trimmed.length < 8) {
    return { valid: false, error: 'Please include at least 8 characters describing the issue.' };
  }
  if (trimmed.length > 2000) {
    return { valid: false, error: 'Report details must be under 2,000 characters.' };
  }
  return { valid: true };
}

