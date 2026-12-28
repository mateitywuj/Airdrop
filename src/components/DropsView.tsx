import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Copy, Lock, ShieldCheck } from 'lucide-react';
import { SUPPORTED_CHAINS } from '../config/contracts';
import type { ClaimReceipt, MembershipTierId, MonthlyDropMilestone, WalletSession } from '../types';
import { computeCohortProgress, formatNumber, shortenAddress } from '../utils/wardLogic';
import { ClaimBurst } from './ClaimBurst';
import { RollingCountdown } from './RollingCountdown';

interface DropsViewProps {
  activeSeasonName: string;
  seasonEndIso: string;
  joinedParticipants: number;
  cohortCap: number;
  wallet: WalletSession | null;
  activeTierId: MembershipTierId | null;
  milestones: MonthlyDropMilestone[];
  receipts: ClaimReceipt[];
  onOpenWalletModal: () => void;
  onClaimMilestone: (milestoneId: string) => void;
  onGoToMembership: () => void;
  onStartPreClaimFee?: () => void;
}

export function DropsView({
  activeSeasonName,
  seasonEndIso,
  joinedParticipants,
  cohortCap,
  wallet,
  activeTierId,
  milestones,
  receipts,
  onOpenWalletModal,
  onClaimMilestone,
  onGoToMembership,
  onStartPreClaimFee,
}: DropsViewProps) {
  const [burstKey, setBurstKey] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const cohort = computeCohortProgress(joinedParticipants, cohortCap);
  const openingMilestone = milestones[0];
  const latestReceipt = receipts[0] ?? null;

  const bonusTokens =
    activeTierId === 'desk' ? 12000 : activeTierId === 'founding' ? 3500 : activeTierId === 'pro' ? 1200 : 0;

  const totalClaimable =
    (openingMilestone && openingMilestone.status === 'claimable'
      ? openingMilestone.memberEstimateTokens + bonusTokens
      : 0);

  const handleClaimClick = (milestoneId: string) => {
    if (!wallet) {
      onOpenWalletModal();
      return;
    }
    if (!activeTierId && onStartPreClaimFee) {
      onStartPreClaimFee();
      return;
    }
    onClaimMilestone(milestoneId);
    setBurstKey((prev) => prev + 1);
  };

  const handleCopyHash = async (receipt: ClaimReceipt) => {
    try {
      await navigator.clipboard.writeText(receipt.txHash);
      setCopiedId(receipt.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-12 pb-24">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 border-b border-white/[0.08] pb-8">
        <div>
          <p className="text-xs text-[#e6c968]">
            {activeSeasonName}
            <span aria-hidden="true" className="text-zinc-500"> · </span>
            <span className="text-zinc-400">
              {formatNumber(joinedParticipants)} / {formatNumber(cohortCap)} wallets joined
            </span>
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-100 text-balance">
            Season Airdrops & Monthly Pools
          </h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">
            Immediate opening allocation plus monthly distributions routed directly to eligible
            member wallets from a capped utility pool. Rewards are variable and not guaranteed cash returns.
          </p>
        </div>

        <RollingCountdown targetIso={seasonEndIso} compact />
      </header>

      {/* Primary Claim Panel */}
      <section className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111114] p-7 sm:p-9">
        <ClaimBurst triggerKey={burstKey} />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs text-zinc-400">
              Round 01 Allocation
              <span aria-hidden="true"> · </span>
              {wallet ? `${shortenAddress(wallet.address)} on ${SUPPORTED_CHAINS[wallet.chainId].name}` : 'Connect wallet to verify eligibility'}
            </p>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="font-mono-tabular text-4xl sm:text-5xl font-semibold tracking-tight text-white">
                {openingMilestone?.status === 'claimed'
                  ? formatNumber(latestReceipt?.tokensClaimed ?? openingMilestone.memberEstimateTokens)
                  : formatNumber(totalClaimable || openingMilestone?.memberEstimateTokens || 0)}
              </span>
              <span className="font-display text-xl text-[#e6c968]">WARD</span>
            </div>

            <p className="text-sm leading-relaxed text-zinc-400 max-w-lg">
              {openingMilestone?.status === 'claimed'
                ? 'Your opening allocation has been recorded. Stay connected for upcoming monthly member distributions below.'
                : activeTierId
                ? `Pass active — includes ${formatNumber(bonusTokens)} bonus Genesis tokens ready to claim.`
                : 'Complete Step 1 (one-time $299 USDC min. Shield Pro fee) before claiming your allocation directly to your wallet.'}
            </p>

            {openingMilestone?.status !== 'claimed' && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono-tabular">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${
                    activeTierId
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                      : 'border-[#d4af37]/45 bg-[#d4af37]/12 text-[#f3dc92]'
                  }`}
                >
                  {activeTierId ? '✓' : '01'} Pass Fee ($299 min.)
                </span>
                <span className="text-zinc-600">→</span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${
                    activeTierId
                      ? 'border-[#d4af37]/45 bg-[#d4af37]/12 text-[#f3dc92]'
                      : 'border-white/[0.08] bg-white/[0.02] text-zinc-500'
                  }`}
                >
                  02 Claim to Wallet
                </span>
              </div>
            )}

            <div className="pt-2">
              <div className="h-1.5 w-full max-w-md overflow-hidden rounded-full bg-white/[0.08]">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: cohort.percent / 100 }}
                  transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: 'left' }}
                  className="h-full w-full bg-[#d4af37]"
                />
              </div>
              <p className="mt-2 text-xs text-zinc-500 font-mono-tabular">
                {cohort.percent}% of Season 01 cohort seats filled ({formatNumber(cohort.remaining)} remaining)
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-3 sm:items-end">
            {openingMilestone?.status === 'claimed' ? (
              <div className="w-full max-w-sm rounded-lg border border-[#10b981]/35 bg-[#10b981]/[0.07] p-5 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#10b981]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Opening Drop Claimed
                </div>
                {latestReceipt && (
                  <>
                    <p className="font-mono-tabular text-xs text-zinc-300">
                      Tx: {shortenAddress(latestReceipt.txHash)}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCopyHash(latestReceipt)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200 hover:text-[#e6c968] cursor-pointer"
                    >
                      {copiedId === latestReceipt.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedId === latestReceipt.id ? 'Receipt hash copied' : 'Copy receipt hash'}
                    </button>
                  </>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-3 w-full max-w-xs">
                <button
                  type="button"
                  onClick={() => handleClaimClick(openingMilestone.id)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#d4af37] px-5 py-3.5 text-sm font-semibold text-[#09090b] hover:bg-[#e6c968] transition-colors cursor-pointer min-h-[48px]"
                >
                  {activeTierId ? (
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4" aria-hidden="true" />
                  )}
                  {!wallet
                    ? 'Connect Wallet to Continue'
                    : activeTierId
                    ? 'Claim Opening Allocation'
                    : 'Pay $299 Fee & Unlock Claim'}
                </button>
                {!activeTierId && (
                  <button
                    type="button"
                    onClick={onGoToMembership}
                    className="w-full rounded-md border border-white/[0.14] px-5 py-2.5 text-xs font-medium text-zinc-200 hover:border-[#d4af37]/50 cursor-pointer min-h-[42px]"
                  >
                    Compare Pass Tiers ($299 – $1,499)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Luminous Monthly Distribution Schedule */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold text-zinc-100">
            Monthly Distribution Schedule
          </h2>
          <p className="text-xs text-zinc-400">
            4 scheduled snapshots
            <span aria-hidden="true"> · </span>
            Direct wallet settlement
          </p>
        </div>

        <div className="relative divide-y divide-[#27272a] border-y border-white/[0.08]">
          {milestones.map((milestone, idx) => {
            const unlocked = !milestone.requiresPass || Boolean(activeTierId);
            const statusText =
              milestone.status === 'claimed'
                ? 'Claimed'
                : milestone.status === 'claimable'
                ? 'Open Now'
                : unlocked
                ? 'Scheduled'
                : 'Pass Required';

            return (
              <motion.div
                key={milestone.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-1 md:grid-cols-12 gap-4 py-6 items-center"
              >
                <div className="md:col-span-5">
                  <p className="text-xs text-zinc-400">
                    {milestone.dateLabel}
                    <span aria-hidden="true"> · </span>
                    <span
                      className={
                        milestone.status === 'claimed'
                          ? 'text-[#10b981]'
                          : milestone.status === 'claimable'
                          ? 'text-[#e6c968]'
                          : 'text-zinc-400'
                      }
                    >
                      {statusText}
                    </span>
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold text-zinc-100">
                    {milestone.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-400 max-w-md">
                    {milestone.description}
                  </p>
                </div>

                <div className="md:col-span-3 md:text-right">
                  <p className="text-xs text-zinc-500">Pool size</p>
                  <p className="font-mono-tabular text-sm font-medium text-zinc-200">
                    {formatNumber(milestone.poolTokens)} WARD
                  </p>
                </div>

                <div className="md:col-span-2 md:text-right">
                  <p className="text-xs text-zinc-500">Est. allocation</p>
                  <p className="font-mono-tabular text-sm font-semibold text-[#e6c968]">
                    {formatNumber(milestone.memberEstimateTokens)} WARD
                  </p>
                </div>

                <div className="md:col-span-2 flex md:justify-end">
                  {milestone.status === 'claimed' ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10b981]">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Claimed
                    </span>
                  ) : milestone.status === 'claimable' ? (
                    <button
                      type="button"
                      onClick={() => handleClaimClick(milestone.id)}
                      className="rounded-md bg-[#d4af37] px-4 py-2 text-xs font-semibold text-[#09090b] hover:bg-[#e6c968] cursor-pointer whitespace-nowrap min-h-[38px]"
                    >
                      {!wallet ? 'Connect to Claim' : activeTierId ? 'Claim Now' : 'Pay Fee & Claim'}
                    </button>
                  ) : unlocked ? (
                    <span className="text-xs font-medium text-zinc-300">Enrolled</span>
                  ) : (
                    <button
                      type="button"
                      onClick={onGoToMembership}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.14] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-[#d4af37]/60 cursor-pointer whitespace-nowrap min-h-[38px]"
                    >
                      <Lock className="h-3.5 w-3.5 text-[#d4af37]" aria-hidden="true" />
                      Requires Pass
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* Receipt history */}
      {receipts.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-zinc-100">Claim Receipts</h2>
          <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111114]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] text-xs text-zinc-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Round</th>
                  <th className="px-5 py-3 font-medium">Network</th>
                  <th className="px-5 py-3 font-medium">Wallet</th>
                  <th className="px-5 py-3 font-medium text-right">Amount</th>
                  <th className="px-5 py-3 font-medium text-right">Tx Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {receipts.map((receipt) => (
                  <tr key={receipt.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-medium text-zinc-100">{receipt.title}</td>
                    <td className="px-5 py-3.5 text-zinc-400">{SUPPORTED_CHAINS[receipt.chainId].name}</td>
                    <td className="px-5 py-3.5 font-mono-tabular text-xs text-zinc-300">
                      {shortenAddress(receipt.walletAddress)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-tabular text-[#e6c968]">
                      {formatNumber(receipt.tokensClaimed)} WARD
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-tabular text-xs text-zinc-400">
                      {shortenAddress(receipt.txHash)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
