export type AppView =
  | 'overview'
  | 'explore'
  | 'campaign'
  | 'calendar'
  | 'drops'
  | 'shield'
  | 'dashboard'
  | 'membership'
  | 'console'
  | 'admin';

export type ChainId = 'base' | 'ethereum' | 'arbitrum';

export type MembershipTierId = 'pro' | 'founding' | 'desk';

export type RiskLevel = 'low' | 'medium' | 'high';

export type PaymentAsset = 'USDC' | 'USDT' | 'ETH';

export type CampaignStatus =
  | 'ongoing'
  | 'upcoming'
  | 'claim_live'
  | 'potential'
  | 'ended';

export type RewardType = 'Token' | 'Points' | 'NFT' | 'Stablecoin';

export type CampaignCategory =
  | 'DeFi'
  | 'Gaming'
  | 'Infrastructure'
  | 'Layer 2'
  | 'Testnet'
  | 'NFT'
  | 'Security'
  | 'Social';

export type CalendarEventType =
  | 'deadline'
  | 'snapshot'
  | 'claim_live'
  | 'announcement';

export type ReportReason =
  | 'Phishing / Scam link'
  | 'Outdated deadline'
  | 'Broken task link'
  | 'Inaccurate reward info'
  | 'Other';

export type ReportStatus = 'open' | 'resolved' | 'dismissed';

export interface ChainConfig {
  id: ChainId;
  name: string;
  hexChainId: string;
  decimalChainId: number;
  nativeSymbol: string;
  rpcUrl: string;
  explorerUrl: string;
  usdcAddress: string;
  usdtAddress: string;
  membershipContract: string;
  distributorContract: string;
  treasuryAddress: string;
}

export interface WalletSession {
  address: string;
  chainId: ChainId;
  mode: 'live' | 'preview';
  source?: 'reown' | 'injected' | 'preview';
  connectedAt: string;
}

export interface TokenApproval {
  id: string;
  tokenSymbol: string;
  tokenName: string;
  spenderName: string;
  spenderAddress: string;
  allowanceLabel: string;
  isUnlimited: boolean;
  risk: RiskLevel;
  riskReason: string;
  chainId: ChainId;
  lastUpdated: string;
  estimatedExposureUsd: number;
  revoked: boolean;
}

export interface MonthlyDropMilestone {
  id: string;
  monthIndex: number;
  title: string;
  dateLabel: string;
  poolTokens: number;
  memberEstimateTokens: number;
  status: 'claimable' | 'claimed' | 'upcoming';
  requiresPass: boolean;
  description: string;
}

export interface MembershipTier {
  id: MembershipTierId;
  name: string;
  subtitle: string;
  priceUsd: number;
  cadenceLabel: string;
  walletLimit: string;
  seatCapLabel: string;
  featured?: boolean;
  genesisGrantTokens: number;
  monthlyDropAccess: string;
  features: string[];
  contractMethod: string;
}

export interface ClaimReceipt {
  id: string;
  milestoneId: string;
  title: string;
  walletAddress: string;
  tokensClaimed: number;
  chainId: ChainId;
  txHash: string;
  claimedAt: string;
  platformFeeUsd: number;
}

export interface RevenueLedgerEntry {
  id: string;
  kind: 'membership' | 'genesis_claim' | 'revoke';
  label: string;
  walletAddress: string;
  chainId: ChainId;
  amountUsd: number;
  paymentAsset?: PaymentAsset;
  paymentAmountLabel?: string;
  tierId?: MembershipTierId;
  txHash: string;
  createdAt: string;
}

export interface CampaignTask {
  id: string;
  title: string;
  detail: string;
  estimatedMinutes: number;
}

export interface AirdropCampaign {
  id: string;
  name: string;
  ticker: string;
  category: CampaignCategory;
  chainId: ChainId;
  status: CampaignStatus;
  rewardType: RewardType;
  verified: boolean;
  featured: boolean;
  isFlagship?: boolean;
  addedDaysAgo: number;
  shortDescription: string;
  overview: string;
  rewardSummary: string;
  deadlineLabel: string;
  officialUrl: string;
  socialLabel: string;
  verificationNote: string;
  securityGrade: 'Verified' | 'Reviewed' | 'Monitor';
  imageUrl: string;
  participantsLabel: string;
  eligibility?: string;
  tasks: CampaignTask[];
}

export interface CalendarEvent {
  id: string;
  campaignId: string;
  title: string;
  projectName: string;
  dateIso: string;
  type: CalendarEventType;
  chainId: ChainId;
  summary: string;
}

export interface CampaignReport {
  id: string;
  campaignId: string;
  campaignName: string;
  reporterUid: string;
  reporterEmail?: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  adminNote?: string;
  createdAtLabel: string;
}

export interface AdminUserRecord {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  linkedWallet: string;
  preferredChain: ChainId;
  emailAlerts: boolean;
  activeTierId: MembershipTierId | null;
  hasJoinedSeason: boolean;
  updatedAtLabel: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  createdAt: string;
  read: boolean;
}

export interface WardAppState {
  activeSeasonName: string;
  seasonEndIso: string;
  totalSeasonPoolTokens: number;
  cohortCap: number;
  joinedParticipants: number;
  wallet: WalletSession | null;
  hasJoinedSeason: boolean;
  activeTierId: MembershipTierId | null;
  approvals: TokenApproval[];
  lastScanAt: string | null;
  milestones: MonthlyDropMilestone[];
  receipts: ClaimReceipt[];
  ledger: RevenueLedgerEntry[];
  scansCompleted: number;
  savedCampaignIds: string[];
  participatingCampaignIds: string[];
  completedTasks: Record<string, string[]>;
  notifications: NotificationItem[];
  newsletterEmail: string | null;
}
