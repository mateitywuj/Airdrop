import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Copy,
  Layers,
  LogOut,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { ASSET_PATHS, CHAIN_LIST, SUPPORTED_CHAINS } from '../config/contracts';
import { MEMBERSHIP_TIERS } from '../data/seed';
import type {
  AirdropCampaign,
  AppView,
  ClaimReceipt,
  MembershipTier,
  MembershipTierId,
  MonthlyDropMilestone,
  WalletSession,
} from '../types';
import {
  computeCohortProgress,
  formatNumber,
  isValidNewsletterEmail,
  shortenAddress,
} from '../utils/wardLogic';
import { CampaignCard } from './CampaignCard';
import { ClaimBurst } from './ClaimBurst';
import { DecodeNumber } from './DecodeNumber';
import { VaultReveal } from './LuxuryMotion';
import { MagneticButton } from './MagneticButton';
import { MoltenGoldCanvas } from './MoltenGoldCanvas';
import { NetworkConstellation } from './NetworkConstellation';
import { ParallaxStage } from './ParallaxStage';
import { RollingCountdown } from './RollingCountdown';
import { StagedProgress, type StagedPhase } from './StagedProgress';
import { WardVault3D } from './WardVault3D';

const ELIGIBILITY_PHASES: StagedPhase[] = [
  {
    label: 'Resolving wallet snapshot',
    detail: 'Checking connected address activity across supported EVM networks.',
    durationMs: 550,
  },
  {
    label: 'Verifying Season 01 cohort index',
    detail: 'Matching address proof against active airdrop window seats.',
    durationMs: 650,
  },
  {
    label: 'Computing opening allocation',
    detail: 'Preparing unlocked WARD allocation and eligible pass bonuses.',
    durationMs: 650,
  },
];

const CLAIM_PHASES: StagedPhase[] = [
  {
    label: 'Preparing claim proof',
    detail: 'Assembling opening allocation receipt with zero hidden deductions.',
    durationMs: 750,
  },
  {
    label: 'Confirming distribution receipt',
    detail: 'Verifying Season 01 allocation availability in the pool.',
    durationMs: 950,
  },
  {
    label: 'Settling allocation',
    detail: 'Finalizing claim hash and recording your wallet receipt.',
    durationMs: 850,
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'Discover Opportunities',
    detail: 'Browse curated live, upcoming, and testnet campaigns across Base, Ethereum, and Arbitrum.',
    icon: Compass,
  },
  {
    num: '02',
    title: 'Explore Requirements',
    detail: 'Check eligibility details, official links, deadlines, and Wallet Shield safety notes.',
    icon: ShieldCheck,
  },
  {
    num: '03',
    title: 'Participate with Checklists',
    detail: 'Follow transparent step-by-step tasks and save progress synced to your account.',
    icon: Layers,
  },
  {
    num: '04',
    title: 'Track Your Rewards',
    detail: 'Monitor claims, snapshots, calendar deadlines, and wallet health from your Dashboard.',
    icon: Sparkles,
  },
];

const PLATFORM_FEATURES = [
  {
    title: 'Wallet Shield Diagnostics',
    detail: 'Inspect open unlimited ERC-20 token approvals before interacting with new protocols.',
    icon: ShieldCheck,
  },
  {
    title: 'Synced Watchlist & Tasks',
    detail: 'Sign in with Google to keep bookmarked campaigns and task progress synced across devices.',
    icon: Layers,
  },
  {
    title: 'Live Airdrop Calendar',
    detail: 'Never miss snapshot dates, claim live windows, or project announcements.',
    icon: CalendarDays,
  },
  {
    title: 'Transparent Reporting',
    detail: 'Community-powered flagging sends suspicious or outdated listings straight to review.',
    icon: TrendingUp,
  },
];

const FAQS = [
  {
    q: 'Are wallets safe to connect on WARD?',
    a: 'Yes. Connecting a wallet only performs read-only address verification. WARD never requests seed phrases, private keys, or unlimited token approvals.',
  },
  {
    q: 'Are airdrop reward amounts guaranteed cash returns?',
    a: 'No. Utility token allocations, points programs, and ecosystem rewards are variable and depend on project distribution rules and participation eligibility.',
  },
  {
    q: 'How does the Google Sign-In account work?',
    a: 'Signing in with Google lets you sync your saved watchlist, checklist progress, and campaign reports securely across devices using Firestore.',
  },
  {
    q: 'Which networks does WARD currently track?',
    a: 'WARD tracks curated opportunities and token approvals across Base, Ethereum Mainnet, and Arbitrum One.',
  },
];

interface OverviewViewProps {
  activeSeasonName: string;
  seasonEndIso: string;
  totalSeasonPoolTokens: number;
  joinedParticipants: number;
  cohortCap: number;
  wallet: WalletSession | null;
  activeTierId: MembershipTierId | null;
  milestones: MonthlyDropMilestone[];
  receipts: ClaimReceipt[];
  foundingTier: MembershipTier;
  campaigns: AirdropCampaign[];
  savedCampaignIds: string[];
  completedTasks: Record<string, string[]>;
  newsletterEmail: string | null;
  onNavigate: (view: AppView) => void;
  onOpenDetail: (campaignId: string) => void;
  onToggleSave: (campaignId: string) => void;
  onSubscribeNewsletter: (email: string) => void;
  onOpenWalletModal: () => void;
  onDisconnectWallet: () => void;
  onClaimMilestone: (milestoneId: string) => void;
  onSelectTierForContract: (tier: MembershipTier) => void;
}

export function OverviewView({
  activeSeasonName,
  seasonEndIso,
  totalSeasonPoolTokens,
  joinedParticipants,
  cohortCap,
  wallet,
  activeTierId,
  milestones,
  receipts,
  campaigns,
  savedCampaignIds,
  newsletterEmail,
  onNavigate,
  onOpenDetail,
  onToggleSave,
  onSubscribeNewsletter,
  onOpenWalletModal,
  onDisconnectWallet,
  onClaimMilestone,
  onSelectTierForContract,
}: OverviewViewProps) {
  const [eligPhase, setEligPhase] = useState<number | null>(null);
  const [eligChecked, setEligChecked] = useState(false);
  const [claimPhase, setClaimPhase] = useState<number | null>(null);
  const [showBurst, setShowBurst] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const howItWorksRef = useRef<HTMLElement | null>(null);

  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  const genesis = milestones.find((m) => m.id === 'drop-genesis') ?? milestones[0];
  const genesisClaimed = genesis?.status === 'claimed';
  const cohort = computeCohortProgress(joinedParticipants, cohortCap);
  const bonusTokens =
    activeTierId === 'desk' ? 12000 : activeTierId === 'founding' ? 3500 : activeTierId === 'pro' ? 1200 : 0;
  const totalOpeningEstimate = (genesis?.memberEstimateTokens ?? 0) + bonusTokens;
  const latestReceipt = receipts[0];

  const featuredCampaigns = campaigns.filter((c) => c.featured).slice(0, 3);
  const featuredIds = new Set(featuredCampaigns.map((c) => c.id));
  const recentCampaigns = [...campaigns]
    .filter((c) => !featuredIds.has(c.id))
    .sort((a, b) => a.addedDaysAgo - b.addedDaysAgo)
    .slice(0, 3);
  const activeCount = campaigns.filter((c) => c.status === 'ongoing' || c.status === 'claim_live').length;
  const verifiedCount = campaigns.filter((c) => c.verified).length;
  const completedCount = campaigns.filter((c) => c.status === 'ended').length;

  const runEligibilityCheck = () => {
    if (!wallet) {
      onOpenWalletModal();
      return;
    }
    setEligChecked(false);
    setEligPhase(0);
    let elapsed = 0;
    ELIGIBILITY_PHASES.forEach((phase, idx) => {
      if (idx > 0) {
        const id = window.setTimeout(() => setEligPhase(idx), elapsed);
        timersRef.current.push(id);
      }
      elapsed += phase.durationMs;
    });
    const doneId = window.setTimeout(() => {
      setEligPhase(null);
      setEligChecked(true);
    }, elapsed + 100);
    timersRef.current.push(doneId);
  };

  const runClaim = () => {
    if (!wallet) {
      onOpenWalletModal();
      return;
    }
    if (!activeTierId) {
      onSelectTierForContract(MEMBERSHIP_TIERS[0]);
      return;
    }
    if (!genesis || genesisClaimed) return;
    setClaimPhase(0);
    let elapsed = 0;
    CLAIM_PHASES.forEach((phase, idx) => {
      if (idx > 0) {
        const id = window.setTimeout(() => setClaimPhase(idx), elapsed);
        timersRef.current.push(id);
      }
      elapsed += phase.durationMs;
    });
    const doneId = window.setTimeout(() => {
      setClaimPhase(null);
      onClaimMilestone(genesis.id);
      setShowBurst(true);
    }, elapsed + 100);
    timersRef.current.push(doneId);
  };

  const handleCopyAddress = () => {
    if (!wallet?.address) return;
    navigator.clipboard?.writeText(wallet.address).catch(() => {});
    setCopiedAddr(true);
    window.setTimeout(() => setCopiedAddr(false), 1600);
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidNewsletterEmail(emailInput)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError(null);
    onSubscribeNewsletter(emailInput.trim());
    setEmailInput('');
  };

  return (
    <div className="relative z-10">
      {/* 1. Cinematic 3D Obsidian & Metallic Gold Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        <ParallaxStage offset={26} className="absolute inset-0">
          <img
            src={ASSET_PATHS.heroVault}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-34 animate-cinema-breath"
          />
        </ParallaxStage>
        <div className="pointer-events-none absolute inset-0">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/84 to-[#09090b]/55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-transparent to-[#09090b]/60"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-[12%] -translate-y-1/2 h-[420px] w-[420px] rounded-full bg-[#d4af37]/14 blur-[130px]"
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* Editorial Copy Column */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.19, 1, 0.22, 1] }}
              className="lg:col-span-6 order-2 lg:order-1 text-center lg:text-left"
            >
              <p className="inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-mono-tabular uppercase tracking-[0.28em] text-[#f3dc92] mb-5">
                <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-transparent to-[#d4af37]" />
                Season 01 · Private Vault
                <span aria-hidden="true" className="h-px w-6 bg-gradient-to-l from-transparent to-[#d4af37] lg:hidden" />
              </p>
              <h1 className="font-display text-4xl sm:text-6xl xl:text-[64px] font-extrabold tracking-tight leading-[1.04] ward-gradient-text">
                Discover. Participate. Earn.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#a1a1aa] leading-relaxed max-w-xl mx-auto lg:mx-0">
                Explore curated mainnet airdrop opportunities, verify contract approvals with Wallet Shield, and track every snapshot and reward across Base, Ethereum, and Arbitrum.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
                <MagneticButton
                  onClick={() => onNavigate('explore')}
                  className="px-7 py-3.5 rounded-xl ward-gold-btn text-sm font-semibold cursor-pointer"
                >
                  Explore Airdrops
                  <ArrowRight className="w-4 h-4" />
                </MagneticButton>
                <button
                  type="button"
                  onClick={() =>
                    howItWorksRef.current?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="px-6 py-3.5 rounded-xl border border-white/[0.12] bg-[#111114]/80 hover:border-[#d4af37]/55 hover:text-[#f3dc92] text-sm font-medium text-[#f4f4f5] backdrop-blur-md transition active:scale-[0.985] cursor-pointer"
                >
                  How It Works
                </button>
              </div>
            </motion.div>

            {/* Live Interactive 3D Metallic Gold Vault Sculpture */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.1, ease: [0.19, 1, 0.22, 1] }}
              className="lg:col-span-6 order-1 lg:order-2 relative flex items-center justify-center"
            >
              <div className="relative w-full max-w-[340px] sm:max-w-[440px] lg:max-w-[560px] h-[280px] sm:h-[380px] lg:h-[460px]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-8 rounded-full border border-[#d4af37]/15 bg-gradient-to-b from-[#d4af37]/[0.04] to-transparent"
                />
                <WardVault3D />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 2. Live WARD Season 01 Claim Card (Directly Below Hero) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 sm:-mt-10 relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15, ease: [0.19, 1, 0.22, 1] }}
          className="relative ward-gold-sweep rounded-2xl border border-[#d4af37]/30 bg-[#111114]/94 backdrop-blur-xl p-6 sm:p-8 shadow-[0_32px_80px_-30px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(230,201,104,0.18)] overflow-hidden"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f3dc92]/80 to-transparent"
          />
          <ClaimBurst active={showBurst} onComplete={() => setShowBurst(false)} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 min-w-0 space-y-5">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="px-2.5 py-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 text-emerald-300 font-medium">
                  Claim Live
                </span>
                <span className="font-medium text-[#f4f4f5]">{activeSeasonName}</span>
                <span aria-hidden="true" className="text-[#71717a]">·</span>
                <span className="text-[#a1a1aa]">
                  Pool: <span className="font-mono-tabular text-[#f4f4f5]">{formatNumber(totalSeasonPoolTokens)} WARD</span>
                </span>
              </div>

              <div>
                <p className="text-xs text-[#a1a1aa] uppercase tracking-wider mb-3">
                  Opening window closes in
                </p>
                <RollingCountdown targetIso={seasonEndIso} />
              </div>

              <div className="space-y-2 max-w-lg">
                <div className="flex justify-between text-xs text-[#a1a1aa]">
                  <span>Season 01 cohort seats</span>
                  <span className="font-mono-tabular text-[#f4f4f5]">
                    {joinedParticipants} / {cohortCap} ({cohort.percent}%)
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#09090b] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#b89222] via-[#d4af37] to-[#f0d77b] transition-all duration-500"
                    style={{ width: `${cohort.percent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#17171c]/90 p-5 sm:p-6 space-y-4">
              {!wallet ? (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-[#a1a1aa]">
                      Opening Allocation
                    </span>
                    <span className="text-xs text-[#e6c968]">Read-only check</span>
                  </div>
                  <p className="font-display text-xl font-bold text-[#f4f4f5]">
                    Verify your wallet for Season 01
                  </p>
                  <p className="text-xs text-[#a1a1aa] leading-relaxed">
                    Connect with WalletConnect or a browser wallet on Base, Ethereum, or Arbitrum. Zero approvals required to check eligibility.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenWalletModal}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl ward-gold-btn text-sm font-semibold hover:brightness-110 transition cursor-pointer"
                  >
                    <Wallet className="w-4 h-4" />
                    Connect Wallet
                  </button>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="inline-flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-[#f4f4f5]">
                        {shortenAddress(wallet.address)}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyAddress}
                        className="text-[#a1a1aa] hover:text-white cursor-pointer"
                        aria-label="Copy connected address"
                      >
                        {copiedAddr ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={onDisconnectWallet}
                      className="inline-flex items-center gap-1 text-[#a1a1aa] hover:text-white cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Disconnect
                    </button>
                  </div>

                  {eligPhase !== null ? (
                    <StagedProgress phases={ELIGIBILITY_PHASES} activeIndex={eligPhase} />
                  ) : claimPhase !== null ? (
                    <StagedProgress phases={CLAIM_PHASES} activeIndex={claimPhase} tone="emerald" />
                  ) : genesisClaimed ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-emerald-300 text-sm font-semibold">
                        <CheckCircle2 className="w-4 h-4" />
                        Opening allocation claimed
                      </div>
                      <p className="text-xs text-[#a1a1aa] leading-relaxed">
                        {latestReceipt
                          ? `${formatNumber(latestReceipt.tokensClaimed)} WARD recorded on ${SUPPORTED_CHAINS[latestReceipt.chainId].name}.`
                          : 'Your receipt is logged inside your Dashboard.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onNavigate('dashboard')}
                        className="w-full px-4 py-2.5 rounded-lg border border-white/[0.08] bg-[#111114] hover:border-[#d4af37]/50 text-xs font-medium text-[#f4f4f5] cursor-pointer"
                      >
                        Open My Dashboard
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-[#a1a1aa]">
                          {eligChecked ? 'Verified Opening Estimate' : 'Estimated Season 01 Allocation'}
                        </p>
                        <p className="font-display text-3xl font-bold text-[#f4f4f5] tabular-nums mt-0.5">
                          <DecodeNumber value={totalOpeningEstimate} />{' '}
                          <span className="text-base font-medium text-[#e6c968]">WARD</span>
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={runEligibilityCheck}
                          className="px-4 py-2.5 rounded-lg border border-white/[0.08] bg-[#111114] hover:border-[#d4af37]/50 text-xs font-medium text-[#f4f4f5] cursor-pointer"
                        >
                          Verify Snapshot
                        </button>
                        <button
                          type="button"
                          onClick={runClaim}
                          className="px-4 py-2.5 rounded-lg ward-gold-btn text-xs font-semibold cursor-pointer"
                        >
                          {activeTierId ? 'Claim WARD' : 'Pay $299 Fee & Claim'}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* 3. Statistics Band */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-6">
        <VaultReveal>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Active Campaigns', value: activeCount, suffix: '' },
              { label: 'Verified Projects', value: verifiedCount, suffix: '' },
              { label: 'Completed Rounds', value: completedCount, suffix: '' },
              { label: 'Supported Networks', value: CHAIN_LIST.length, suffix: '' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="relative rounded-xl ward-obsidian-card px-5 py-5 overflow-hidden hover:border-[#d4af37]/40 transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-4 bottom-4 w-px bg-gradient-to-b from-transparent via-[#e6c968]/65 to-transparent"
                />
                <p className="font-display text-3xl sm:text-4xl font-bold ward-gradient-text tabular-nums">
                  <DecodeNumber value={stat.value} />
                  {stat.suffix}
                </p>
                <p className="text-xs sm:text-sm text-[#a1a1aa] mt-1">{stat.label}</p>
              </div>
            ))}
          </div>
        </VaultReveal>
      </section>

      {/* 4. Featured Airdrops */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <VaultReveal>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono-tabular uppercase tracking-[0.22em] text-[#d4af37] mb-1.5">
                Curated Picks
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f4f4f5]">
                Featured Airdrops
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('explore')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e6c968] hover:text-white transition cursor-pointer"
            >
              View all campaigns
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </VaultReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredCampaigns.map((campaign, idx) => (
            <VaultReveal key={campaign.id} delay={idx * 0.07}>
              <CampaignCard
                campaign={campaign}
                saved={savedCampaignIds.includes(campaign.id)}
                onToggleSave={onToggleSave}
                onOpen={onOpenDetail}
              />
            </VaultReveal>
          ))}
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="ward-section-divider" />
      </div>

      {/* 5. Recently Added */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <VaultReveal>
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono-tabular uppercase tracking-[0.22em] text-[#d4af37] mb-1.5">
                Fresh Listings
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f4f4f5]">
                Recently Added
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#e6c968] hover:text-white transition cursor-pointer"
            >
              Open calendar
              <CalendarDays className="w-4 h-4" />
            </button>
          </div>
        </VaultReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {recentCampaigns.map((campaign, idx) => (
            <VaultReveal key={campaign.id} delay={idx * 0.07}>
              <CampaignCard
                campaign={campaign}
                saved={savedCampaignIds.includes(campaign.id)}
                onToggleSave={onToggleSave}
                onOpen={onOpenDetail}
              />
            </VaultReveal>
          ))}
        </div>
      </section>

      {/* 6. Supported Networks — Etched Obsidian Topo + Live Constellation */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <VaultReveal>
          <div className="relative overflow-hidden rounded-2xl border border-[#d4af37]/25 bg-[#0e0e11] p-7 sm:p-10 shadow-[0_28px_72px_-30px_rgba(0,0,0,0.95)]">
            <img
              src={ASSET_PATHS.networksTopoBg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090b]/92 via-[#09090b]/72 to-[#09090b]/88"
            />
            <NetworkConstellation className="hidden lg:block absolute right-6 top-1/2 -translate-y-1/2 w-[380px] h-[220px] opacity-85" />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="max-w-lg">
                <p className="text-[11px] font-mono-tabular uppercase tracking-[0.24em] text-[#e6c968] mb-2">
                  Cross-Chain Infrastructure
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f4f4f5]">
                  Supported Blockchain Networks
                </h2>
                <p className="text-sm text-[#a1a1aa] mt-2 leading-relaxed">
                  Read-only eligibility scanning, approval checks, and curated campaign discovery across major EVM ecosystems.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 sm:gap-4 lg:min-w-[360px]">
                {CHAIN_LIST.map((chain) => (
                  <div
                    key={chain.id}
                    className="rounded-xl border border-[#d4af37]/25 bg-[#09090b]/82 backdrop-blur-md px-4 py-3.5 text-center hover:border-[#e6c968]/60 transition-colors"
                  >
                    <p className="font-display text-sm sm:text-base font-semibold text-[#f4f4f5]">
                      {chain.name}
                    </p>
                    <p className="text-[11px] font-mono-tabular text-[#e6c968]/85 mt-0.5">
                      ID {chain.decimalChainId}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </VaultReveal>
      </section>

      {/* 7. How It Works */}
      <section
        ref={howItWorksRef}
        id="how-it-works"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16"
      >
        <VaultReveal>
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-mono-tabular uppercase tracking-[0.22em] text-[#d4af37] mb-2">
              Workflow
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#f4f4f5]">
              How WARD Works
            </h2>
          </div>
        </VaultReveal>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Connecting gold timeline rail (desktop) */}
          <span
            aria-hidden="true"
            className="hidden lg:block pointer-events-none absolute left-10 right-10 top-11 h-px bg-gradient-to-r from-[#d4af37]/15 via-[#d4af37]/50 to-[#d4af37]/15"
          />
          {HOW_IT_WORKS_STEPS.map((step, idx) => {
            const Icon = step.icon;
            return (
              <VaultReveal key={step.num} delay={idx * 0.08}>
                <div className="relative h-full rounded-xl ward-obsidian-card p-6 flex flex-col hover:border-[#d4af37]/40 transition-colors">
                  <div className="flex items-center justify-between mb-4">
                    <span className="relative z-10 w-10 h-10 rounded-lg bg-[#d4af37]/14 border border-[#d4af37]/40 flex items-center justify-center shadow-[0_0_24px_-8px_rgba(212,175,55,0.5)]">
                      <Icon className="w-5 h-5 text-[#f3dc92]" />
                    </span>
                    <span className="font-mono-tabular text-xs text-[#d4af37]/70">{step.num}</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-[#f4f4f5]">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#a1a1aa] mt-2 leading-relaxed">{step.detail}</p>
                </div>
              </VaultReveal>
            );
          })}
        </div>
      </section>

      {/* 8. Security & Transparency Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-2xl border border-white/[0.08] bg-[#111114] p-6 sm:p-10 overflow-hidden">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-mono-tabular uppercase tracking-[0.18em] text-[#d4af37]">
              Security &amp; Transparency
            </p>
            <h2 className="font-display text-3xl font-bold text-[#f4f4f5] leading-tight">
              Built to protect your wallet before every claim
            </h2>
            <p className="text-sm sm:text-base text-[#a1a1aa] leading-relaxed">
              Every listing includes domain verification notes, explicit risk grades, and direct access to Wallet Shield to revoke risky unlimited approvals.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="space-y-1">
                    <p className="text-sm font-semibold text-[#f4f4f5] inline-flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#d4af37]" />
                      {feat.title}
                    </p>
                    <p className="text-xs text-[#a1a1aa] leading-relaxed">{feat.detail}</p>
                  </div>
                );
              })}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('shield')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#17171c] border border-[#d4af37]/40 hover:border-[#d4af37] text-sm font-medium text-[#f4f4f5] transition cursor-pointer"
              >
                Open Wallet Shield
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-xl overflow-hidden border border-[#d4af37]/30 bg-[#09090b] p-1.5 shadow-[0_28px_70px_-28px_rgba(0,0,0,0.95)] aspect-[4/3]">
              <div className="relative h-full w-full rounded-lg overflow-hidden">
                <img
                  src={ASSET_PATHS.securityPrism}
                  alt="WARD gold prism security shield visualization"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover animate-cinema-breath"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f4f4f5] text-center mb-8">
          Frequently Asked Questions
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl border border-white/[0.08] bg-[#17171c]/75 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left cursor-pointer"
                >
                  <span className="font-medium text-sm sm:text-base text-[#f4f4f5]">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#a1a1aa] shrink-0 transition-transform ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-4 text-sm text-[#a1a1aa] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. Newsletter — Swiss Vault Door + Molten Gold Caustic Flow */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-20">
        <VaultReveal>
          <div className="relative ward-gold-sweep rounded-2xl border border-[#d4af37]/35 bg-[#0b0b0e] p-8 sm:p-12 text-center overflow-hidden shadow-[0_32px_84px_-28px_rgba(0,0,0,0.96)]">
            <img
              src={ASSET_PATHS.newsletterVaultDoor}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-52 animate-cinema-breath"
            />
            <MoltenGoldCanvas opacity={0.42} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#09090b]/78 via-[#09090b]/68 to-[#09090b]/86"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f3dc92]/85 to-transparent"
            />
            <div className="relative z-10">
              <p className="text-[11px] font-mono-tabular uppercase tracking-[0.26em] text-[#f3dc92] mb-2">
                Vault Dispatches
              </p>
              <h2 className="font-display text-2xl sm:text-4xl font-bold ward-gradient-text">
                Stay ahead of verified snapshots
              </h2>
              <p className="text-sm sm:text-base text-[#d4d4d8] mt-2.5 max-w-lg mx-auto">
                Receive concise weekly updates on newly verified airdrop windows, claim deadlines, and security advisories.
              </p>

          {newsletterEmail ? (
            <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              Subscribed with {newsletterEmail}
            </div>
          ) : (
            <form
              onSubmit={handleNewsletterSubmit}
              className="mt-6 max-w-md mx-auto flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@domain.com"
                aria-label="Email address for newsletter"
                className="flex-1 rounded-lg border border-white/[0.08] bg-[#09090b] px-4 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#d4af37] focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg ward-gold-btn text-sm font-semibold hover:brightness-110 transition cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          )}
          {emailError && <p className="text-xs text-rose-400 mt-2">{emailError}</p>}
            </div>
          </div>
        </VaultReveal>
      </section>
    </div>
  );
}
