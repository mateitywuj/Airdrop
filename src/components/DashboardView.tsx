import { useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  CheckCheck,
  Compass,
  LayoutDashboard,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  Wallet,
} from 'lucide-react';
import { ASSET_PATHS, SUPPORTED_CHAINS } from '../config/contracts';
import { useAuth } from './FirebaseProvider';
import type {
  AirdropCampaign,
  AppView,
  ClaimReceipt,
  MembershipTierId,
  NotificationItem,
  TokenApproval,
  WalletSession,
} from '../types';
import {
  computeCampaignTaskProgress,
  computeSecurityScore,
  formatNumber,
  shortenAddress,
} from '../utils/wardLogic';
import { motion } from 'framer-motion';
import { CampaignCard } from './CampaignCard';
import { DecodeNumber } from './DecodeNumber';

interface DashboardViewProps {
  campaigns: AirdropCampaign[];
  wallet: WalletSession | null;
  activeTierId: MembershipTierId | null;
  approvals: TokenApproval[];
  receipts: ClaimReceipt[];
  savedCampaignIds: string[];
  participatingCampaignIds: string[];
  completedTasks: Record<string, string[]>;
  notifications: NotificationItem[];
  newsletterEmail: string | null;
  onToggleSave: (campaignId: string) => void;
  onOpenDetail: (campaignId: string) => void;
  onNavigate: (view: AppView) => void;
  onOpenWalletModal: () => void;
  onMarkAllRead: () => void;
  onResetPreview: () => void;
}

type DashboardTab = 'overview' | 'airdrops' | 'saved' | 'rewards' | 'notifications' | 'settings';

const SIDEBAR_TABS: Array<{ id: DashboardTab; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'airdrops', label: 'My Airdrops', icon: Compass },
  { id: 'saved', label: 'Saved', icon: Bookmark },
  { id: 'rewards', label: 'Rewards', icon: Trophy },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Wallets & Settings', icon: Settings },
];

export function DashboardView({
  campaigns,
  wallet,
  activeTierId,
  approvals,
  receipts,
  savedCampaignIds,
  participatingCampaignIds,
  completedTasks,
  notifications,
  newsletterEmail,
  onToggleSave,
  onOpenDetail,
  onNavigate,
  onOpenWalletModal,
  onMarkAllRead,
  onResetPreview,
}: DashboardViewProps) {
  const { user, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');

  const security = useMemo(() => computeSecurityScore(approvals), [approvals]);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const savedCampaigns = campaigns.filter((c) => savedCampaignIds.includes(c.id));
  const participatingCampaigns = campaigns.filter((c) => participatingCampaignIds.includes(c.id));
  const totalTokensClaimed = receipts.reduce((sum, r) => sum + r.tokensClaimed, 0);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="hidden lg:block pb-3 border-b border-white/[0.08]">
            <p className="text-xs font-mono-tabular uppercase tracking-[0.16em] text-[#d4af37]">
              Member Hub
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#f4f4f5]">Dashboard</h1>
          </div>

          <nav
            aria-label="Dashboard sections"
            className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0"
          >
            {SIDEBAR_TABS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'text-[#f4f4f5]'
                      : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="ward-dash-tab"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#17171c] border border-[#d4af37]/40 shadow-[inset_0_1px_0_rgba(230,201,104,0.14)]"
                    />
                  )}
                  <Icon className={`relative z-10 w-4 h-4 ${active ? 'text-[#e6c968]' : ''}`} />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span className="relative z-10 ml-auto text-[11px] font-mono-tabular px-1.5 py-0.5 rounded bg-[#d4af37]/25 text-[#f3dc92]">
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {!user && (
            <div className="rounded-xl ward-obsidian-card p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-medium text-[#f4f4f5]">
                <User className="w-3.5 h-3.5 text-[#d4af37]" />
                Sync across devices
              </div>
              <p className="text-xs text-[#a1a1aa] leading-relaxed">
                Sign in with Google to save your watchlist and checklist progress to your account.
              </p>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="w-full py-2.5 rounded-lg ward-gold-btn text-xs font-semibold cursor-pointer"
              >
                Continue with Google
              </button>
            </div>
          )}
        </aside>

        {/* Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {activeTab === 'overview' && (
            <>
              <div className="relative overflow-hidden rounded-2xl border border-[#d4af37]/28 bg-[#0c0c10] p-6 sm:p-7 shadow-[0_24px_60px_-28px_rgba(0,0,0,0.95)]">
                <img
                  src={ASSET_PATHS.dashboardTerminalBg}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090b]/90 via-[#09090b]/70 to-[#09090b]/55"
                />
                <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-mono-tabular uppercase tracking-[0.24em] text-[#f3dc92]">
                      Private Vault Terminal
                    </p>
                    <h2 className="font-display text-2xl font-bold text-[#f4f4f5] mt-1">
                      {user?.displayName || (wallet ? shortenAddress(wallet.address) : 'Welcome to WARD')}
                    </h2>
                    <p className="text-xs text-[#d4d4d8] mt-1">
                      {wallet
                        ? `Connected on ${SUPPORTED_CHAINS[wallet.chainId].name} · ${activeTierId ? `${activeTierId.toUpperCase()} Pass` : 'Standard Member'}`
                        : 'Connect your wallet to monitor live approvals, checklists, and reward windows.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenWalletModal}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg ward-gold-btn text-xs font-semibold cursor-pointer shrink-0"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    {wallet ? 'Manage Wallet' : 'Connect Wallet'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="relative rounded-xl ward-obsidian-card p-5 overflow-hidden">
                  <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-px bg-gradient-to-b from-transparent via-[#d4af37]/60 to-transparent" />
                  <p className="text-xs text-[#a1a1aa]">Saved Watchlist</p>
                  <p className="font-display text-3xl font-bold text-[#f4f4f5] tabular-nums mt-1">
                    <DecodeNumber value={savedCampaigns.length} />
                  </p>
                </div>
                <div className="relative rounded-xl ward-obsidian-card p-5 overflow-hidden">
                  <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-px bg-gradient-to-b from-transparent via-[#d4af37]/60 to-transparent" />
                  <p className="text-xs text-[#a1a1aa]">Active Checklists</p>
                  <p className="font-display text-3xl font-bold text-[#f4f4f5] tabular-nums mt-1">
                    <DecodeNumber value={participatingCampaigns.length} />
                  </p>
                </div>
                <div className="relative rounded-xl ward-obsidian-card p-5 overflow-hidden">
                  <span aria-hidden="true" className="absolute left-0 top-4 bottom-4 w-px bg-gradient-to-b from-transparent via-[#e6c968]/70 to-transparent" />
                  <p className="text-xs text-[#a1a1aa]">WARD Claimed</p>
                  <p className="font-display text-3xl font-bold ward-gradient-text tabular-nums mt-1">
                    <DecodeNumber value={totalTokensClaimed} />
                  </p>
                </div>
                <div className="relative rounded-xl ward-obsidian-card p-5 overflow-hidden">
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-4 bottom-4 w-px bg-gradient-to-b from-transparent to-transparent ${
                      security.grade === 'Strong'
                        ? 'via-emerald-400/60'
                        : security.grade === 'Caution'
                        ? 'via-[#d4af37]/70'
                        : 'via-red-400/70'
                    }`}
                  />
                  <p className="text-xs text-[#a1a1aa]">Shield Score</p>
                  <p
                    className={`font-display text-3xl font-bold tabular-nums mt-1 ${
                      security.grade === 'Strong'
                        ? 'text-emerald-300'
                        : security.grade === 'Caution'
                        ? 'text-[#e6c968]'
                        : 'text-red-400'
                    }`}
                  >
                    {security.score}<span className="text-base text-[#71717a] font-normal">/100</span>
                  </p>
                </div>
              </div>

              {/* Vault Security Radial Gauge Panel */}
              <div className="ward-gold-sweep rounded-2xl ward-obsidian-card p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <div className="relative h-20 w-20 shrink-0">
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
                      <motion.circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke={security.grade === 'Strong' ? '#10b981' : security.grade === 'Caution' ? '#d4af37' : '#f87171'}
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 42}
                        initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                        animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - security.score / 100) }}
                        transition={{ duration: 0.9, ease: [0.19, 1, 0.22, 1] }}
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-lg font-bold text-[#f4f4f5] leading-none">
                        {security.score}
                      </span>
                      <span className="text-[9px] font-mono-tabular uppercase tracking-wider text-[#a1a1aa] mt-0.5">
                        {security.grade}
                      </span>
                    </div>
                  </div>
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-mono-tabular uppercase tracking-[0.2em] text-[#d4af37]">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Wallet Protection Telemetry
                    </p>
                    <h2 className="font-display text-lg font-semibold text-[#f4f4f5] mt-1">
                      Shield Grade: {security.grade}
                    </h2>
                    <p className="text-xs text-[#a1a1aa] mt-0.5">
                      {security.highRiskCount} high-risk unlimited approvals detected across connected networks.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('shield')}
                  className="px-5 py-2.5 rounded-lg border border-[#d4af37]/45 bg-[#d4af37]/12 hover:bg-[#d4af37]/22 text-xs font-semibold text-[#f3dc92] transition cursor-pointer shrink-0 active:scale-[0.98]"
                >
                  Review Approvals
                </button>
              </div>

              {participatingCampaigns.length > 0 && (
                <section className="space-y-3">
                  <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                    In-Progress Checklists
                  </h2>
                  <div className="space-y-3">
                    {participatingCampaigns.map((c) => {
                      const prog = computeCampaignTaskProgress(completedTasks[c.id], c.tasks.length);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => onOpenDetail(c.id)}
                          className="w-full text-left rounded-xl border border-white/[0.08] bg-[#17171c] hover:border-[#d4af37]/45 p-4 transition cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-4 mb-2">
                            <span className="font-medium text-sm text-[#f4f4f5]">{c.name}</span>
                            <span className="font-mono-tabular text-xs text-[#e6c968]">
                              {prog.completed}/{prog.total} ({prog.percent}%)
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[#09090b] overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-[#b89222] via-[#d4af37] to-[#f0d77b]"
                              style={{ width: `${prog.percent}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
            </>
          )}

          {activeTab === 'airdrops' && (
            participatingCampaigns.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-10 text-center">
                <img
                  src={ASSET_PATHS.dropArtifact}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-xl object-cover mx-auto mb-4 opacity-90"
                />
                <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                  No active campaigns yet
                </h2>
                <p className="text-sm text-[#a1a1aa] mt-1">
                  Open any campaign in the Explorer to start checking off tasks.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('explore')}
                  className="mt-5 px-5 py-2.5 rounded-lg bg-[#d4af37] text-[#09090b] text-sm font-medium cursor-pointer"
                >
                  Browse Explorer
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {participatingCampaigns.map((c) => (
                  <CampaignCard
                    key={c.id}
                    campaign={c}
                    saved={savedCampaignIds.includes(c.id)}
                    onToggleSave={onToggleSave}
                    onOpen={onOpenDetail}
                  />
                ))}
              </div>
            )
          )}

          {activeTab === 'saved' && (
            savedCampaigns.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-10 text-center">
                <img
                  src={ASSET_PATHS.dropArtifact}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 rounded-xl object-cover mx-auto mb-4 opacity-90"
                />
                <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                  Your watchlist is empty
                </h2>
                <p className="text-sm text-[#a1a1aa] mt-1">
                  Bookmark upcoming airdrops to monitor snapshots and deadlines here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {savedCampaigns.map((c) => (
                  <CampaignCard
                    key={c.id}
                    campaign={c}
                    saved
                    onToggleSave={onToggleSave}
                    onOpen={onOpenDetail}
                  />
                ))}
              </div>
            )
          )}

          {activeTab === 'rewards' && (
            <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                    Claim History
                  </h2>
                  <p className="text-xs text-[#a1a1aa]">
                    Total claimed: {formatNumber(totalTokensClaimed)} WARD
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('drops')}
                  className="px-4 py-2 rounded-lg border border-white/[0.08] bg-[#17171c] text-xs font-medium text-[#f4f4f5] hover:border-[#d4af37]/50 cursor-pointer"
                >
                  Monthly Rounds
                </button>
              </div>

              {receipts.length === 0 ? (
                <p className="text-sm text-[#a1a1aa] py-6 text-center">
                  No claim receipts yet. Verify eligibility on the homepage to claim Season 01.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {receipts.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-lg border border-white/[0.08] bg-[#17171c] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-[#f4f4f5]">{r.title}</p>
                        <p className="text-xs font-mono-tabular text-[#a1a1aa]">
                          {SUPPORTED_CHAINS[r.chainId].name} · {shortenAddress(r.txHash)}
                        </p>
                      </div>
                      <span className="font-mono-tabular font-semibold text-emerald-300">
                        +{formatNumber(r.tokensClaimed)} WARD
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">Notifications</h2>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1.5 text-xs text-[#e6c968] hover:text-white cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              </div>
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-4 ${
                      n.read
                        ? 'border-white/[0.08] bg-[#09090b]/60'
                        : 'border-[#d4af37]/35 bg-[#17171c]'
                    }`}
                  >
                    <p className="text-sm font-medium text-[#f4f4f5]">{n.title}</p>
                    <p className="text-xs text-[#a1a1aa] mt-1">{n.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-6 space-y-5">
              <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                Wallets &amp; Profile Settings
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-lg border border-white/[0.08] bg-[#17171c] p-4 space-y-2">
                  <p className="text-xs text-[#a1a1aa] uppercase tracking-wider">Connected Wallet</p>
                  <p className="font-mono-tabular text-sm text-[#f4f4f5]">
                    {wallet ? shortenAddress(wallet.address) : 'No wallet connected'}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenWalletModal}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#e6c968] hover:text-white cursor-pointer"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    {wallet ? 'Manage Wallet' : 'Connect Wallet'}
                  </button>
                </div>

                <div className="rounded-lg border border-white/[0.08] bg-[#17171c] p-4 space-y-2">
                  <p className="text-xs text-[#a1a1aa] uppercase tracking-wider">Membership Tier</p>
                  <p className="text-sm font-semibold text-[#f4f4f5] capitalize">
                    {activeTierId ? `${activeTierId} Pass` : 'Free Member'}
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('membership')}
                    className="text-xs font-medium text-[#e6c968] hover:text-white cursor-pointer"
                  >
                    View Pass Options
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-white/[0.08] bg-[#17171c] p-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#a1a1aa] uppercase tracking-wider">Newsletter Email</p>
                  <p className="text-sm text-[#f4f4f5] mt-0.5">
                    {newsletterEmail || user?.email || 'Not subscribed yet'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onResetPreview}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/[0.08] text-xs text-[#a1a1aa] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Local Data
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
