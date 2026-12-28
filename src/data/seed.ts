import type {
  MembershipTier,
  MonthlyDropMilestone,
  RevenueLedgerEntry,
  TokenApproval,
  WardAppState,
} from '../types';
import { INITIAL_NOTIFICATIONS } from './campaigns';

export const STORAGE_KEY = 'ward_platform_state_v1';

export const MEMBERSHIP_TIERS: MembershipTier[] = [
  {
    id: 'pro',
    name: 'Shield Pro',
    subtitle: 'For active individual wallets',
    priceUsd: 299,
    cadenceLabel: 'per year · exact-amount approval',
    walletLimit: 'Up to 5 wallets',
    seatCapLabel: 'Open enrollment',
    genesisGrantTokens: 1200,
    monthlyDropAccess: 'Standard monthly reward pool',
    contractMethod: 'activateProPass(uint256 exactUsdc)',
    features: [
      'Continuous approval & spender risk monitoring',
      'Instant revoke queue across Ethereum, Base, and Arbitrum',
      'Immediate 1,200 WARD Genesis grant claim',
      'Monthly member reward drop eligibility',
      'CSV export for claims and wallet audits',
    ],
  },
  {
    id: 'founding',
    name: 'Founding Shield',
    subtitle: 'For early cohort members',
    priceUsd: 499,
    cadenceLabel: 'per year · exact-amount approval',
    walletLimit: 'Up to 25 wallets',
    seatCapLabel: 'First 500 wallets',
    featured: true,
    genesisGrantTokens: 3500,
    monthlyDropAccess: 'Priority monthly cohort pool',
    contractMethod: 'mintFoundingShield(uint256 exactUsdc)',
    features: [
      'Full 24/7 protection across 25 watched wallets',
      'Priority alerts for risky approvals and phishing spenders',
      'Immediate 3,500 WARD Genesis grant claim',
      'Monthly Founding Member reward distributions (capped pool)',
      'Permanent Founding badge and locked renewal rate',
    ],
  },
  {
    id: 'desk',
    name: 'Desk Vault',
    subtitle: 'For teams, DAOs, and treasuries',
    priceUsd: 1499,
    cadenceLabel: 'per year · exact-amount approval',
    walletLimit: 'Up to 100 wallets',
    seatCapLabel: 'Limited to 50 desks',
    genesisGrantTokens: 12000,
    monthlyDropAccess: 'Treasury cohort reward tier',
    contractMethod: 'activateDeskVault(uint256 exactUsdc)',
    features: [
      '100+ monitored addresses and multisig signer alerts',
      'Webhook integration for automated security response',
      'Immediate 12,000 WARD Genesis grant claim',
      'Dedicated onboarding and audit-ready export bundles',
      'Zero extra platform fee on all member claims',
    ],
  },
];

export const INITIAL_APPROVALS: TokenApproval[] = [
  {
    id: 'apr-legacy-router',
    tokenSymbol: 'USDC',
    tokenName: 'USD Coin',
    spenderName: 'Legacy Swap Router v1',
    spenderAddress: '0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45',
    allowanceLabel: 'Unlimited',
    isUnlimited: true,
    risk: 'high',
    riskReason: 'Unlimited token allowance granted to an older unmonitored router contract.',
    chainId: 'base',
    lastUpdated: '2026-09-18',
    estimatedExposureUsd: 4250,
    revoked: false,
  },
  {
    id: 'apr-airdrop-claim',
    tokenSymbol: 'WETH',
    tokenName: 'Wrapped Ether',
    spenderName: 'Unknown Campaign Spender',
    spenderAddress: '0x4fA2C1dE9b78a0E44c19015b19b2F44a0E119820',
    allowanceLabel: 'Unlimited',
    isUnlimited: true,
    risk: 'high',
    riskReason: 'Unverified contract with open transferFrom permission.',
    chainId: 'ethereum',
    lastUpdated: '2026-10-04',
    estimatedExposureUsd: 3180,
    revoked: false,
  },
  {
    id: 'apr-nft-market',
    tokenSymbol: 'USDT',
    tokenName: 'Tether USD',
    spenderName: 'Secondary Orderbook Pool',
    spenderAddress: '0x00000000000000ADc04C56Bf30aC9d3c0aAF14dC',
    allowanceLabel: '2,500.00 USDT',
    isUnlimited: false,
    risk: 'medium',
    riskReason: 'Standing stablecoin allowance older than 60 days.',
    chainId: 'arbitrum',
    lastUpdated: '2026-10-22',
    estimatedExposureUsd: 2500,
    revoked: false,
  },
  {
    id: 'apr-bridge',
    tokenSymbol: 'USDC',
    tokenName: 'USD Coin',
    spenderName: 'Canonical Bridge Vault',
    spenderAddress: '0x3154Cf16ccdb4C6d922629664174b904d80F2C35',
    allowanceLabel: '500.00 USDC',
    isUnlimited: false,
    risk: 'low',
    riskReason: 'Bounded single-bridge allowance with active audit history.',
    chainId: 'base',
    lastUpdated: '2026-12-14',
    estimatedExposureUsd: 500,
    revoked: false,
  },
];

export const INITIAL_MILESTONES: MonthlyDropMilestone[] = [
  {
    id: 'drop-genesis',
    monthIndex: 0,
    title: 'Season 1 Opening Airdrop',
    dateLabel: 'Live Now',
    poolTokens: 2500000,
    memberEstimateTokens: 1500,
    status: 'claimable',
    requiresPass: false,
    description: 'Immediate opening allocation available to verified participating wallets in the active cohort window.',
  },
  {
    id: 'drop-month-1',
    monthIndex: 1,
    title: 'Month 1 Shield Distribution',
    dateLabel: 'January 2027',
    poolTokens: 1200000,
    memberEstimateTokens: 850,
    status: 'upcoming',
    requiresPass: true,
    description: 'First monthly member distribution sent to active Shield pass holders with clean wallet hygiene.',
  },
  {
    id: 'drop-month-2',
    monthIndex: 2,
    title: 'Month 2 Loyalty Reward Pool',
    dateLabel: 'February 2027',
    poolTokens: 1200000,
    memberEstimateTokens: 900,
    status: 'upcoming',
    requiresPass: true,
    description: 'Second monthly capped pool weighted by continuous cohort membership and protected wallet count.',
  },
  {
    id: 'drop-month-3',
    monthIndex: 3,
    title: 'Month 3 Season Finale Drop',
    dateLabel: 'March 2027',
    poolTokens: 1600000,
    memberEstimateTokens: 1250,
    status: 'upcoming',
    requiresPass: true,
    description: 'Final Season 1 bonus distribution for wallets holding active membership through the quarter.',
  },
];

export const INITIAL_LEDGER: RevenueLedgerEntry[] = [
  {
    id: 'led-001',
    kind: 'membership',
    label: 'Founding Shield Pass',
    walletAddress: '0x94D2a190F223B41C688eA011b93041A9c8F0112a',
    chainId: 'base',
    amountUsd: 499,
    tierId: 'founding',
    txHash: '0x6a9f3e21b8d4c7120e4a9b15f7c23d8a01e94b5f2c7d8e1a3b4c5d6e7f8a9b01',
    createdAt: '2026-12-26T18:14:00Z',
  },
  {
    id: 'led-002',
    kind: 'membership',
    label: 'Shield Pro Pass',
    walletAddress: '0x38B7c920E415F02A711dC034b65120E8f4A2901b',
    chainId: 'ethereum',
    amountUsd: 299,
    tierId: 'pro',
    txHash: '0x2d4e6f8a0b1c3d5e7f9a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e',
    createdAt: '2026-12-27T04:42:00Z',
  },
  {
    id: 'led-003',
    kind: 'membership',
    label: 'Desk Vault Pass',
    walletAddress: '0xF120a841D992E31B500aA742e81920C1a3D8451c',
    chainId: 'arbitrum',
    amountUsd: 1499,
    tierId: 'desk',
    txHash: '0x9c8b7a6f5e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9a8f7e6d5c4b3a2f1e0d9c8b',
    createdAt: '2026-12-27T11:05:00Z',
  },
];

export function createInitialState(): WardAppState {
  // Set season end ~6 days, 14 hours ahead of current clock so rolling timer is always live.
  const seasonEndMs = Date.now() + (6 * 86400 + 14 * 3600 + 27 * 60 + 42) * 1000;

  return {
    activeSeasonName: 'Season 01 — Genesis Cohort',
    seasonEndIso: new Date(seasonEndMs).toISOString(),
    totalSeasonPoolTokens: 6500000,
    cohortCap: 500,
    joinedParticipants: 318,
    wallet: null,
    hasJoinedSeason: false,
    activeTierId: null,
    approvals: INITIAL_APPROVALS,
    lastScanAt: null,
    milestones: INITIAL_MILESTONES,
    receipts: [],
    ledger: INITIAL_LEDGER,
    scansCompleted: 142,
    savedCampaignIds: ['ward-season-01', 'helios-l2'],
    participatingCampaignIds: ['ward-season-01'],
    completedTasks: {},
    notifications: INITIAL_NOTIFICATIONS,
    newsletterEmail: null,
  };
}

export function loadPersistedState(): WardAppState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<WardAppState>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      // Ensure countdown remains live if persisted snapshot is older than clock
      seasonEndIso:
        parsed.seasonEndIso && new Date(parsed.seasonEndIso).getTime() > Date.now()
          ? parsed.seasonEndIso
          : base.seasonEndIso,
      approvals: Array.isArray(parsed.approvals) ? parsed.approvals : base.approvals,
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : base.milestones,
      receipts: Array.isArray(parsed.receipts) ? parsed.receipts : base.receipts,
      ledger: Array.isArray(parsed.ledger) ? parsed.ledger : base.ledger,
      savedCampaignIds: Array.isArray(parsed.savedCampaignIds)
        ? parsed.savedCampaignIds
        : base.savedCampaignIds,
      participatingCampaignIds: Array.isArray(parsed.participatingCampaignIds)
        ? parsed.participatingCampaignIds
        : base.participatingCampaignIds,
      completedTasks:
        parsed.completedTasks && typeof parsed.completedTasks === 'object'
          ? parsed.completedTasks
          : base.completedTasks,
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications
        : base.notifications,
      newsletterEmail:
        typeof parsed.newsletterEmail === 'string' ? parsed.newsletterEmail : null,
    };
  } catch {
    return createInitialState();
  }
}

export function savePersistedState(state: WardAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export function resetPersistedState(): WardAppState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  }
  return createInitialState();
}
