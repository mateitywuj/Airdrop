import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, RotateCcw } from 'lucide-react';
import { SUPPORTED_CHAINS } from '../config/contracts';
import type { RevenueLedgerEntry } from '../types';
import {
  buildLedgerCsv,
  computeCohortProgress,
  computeFounderMetrics,
  formatCurrency,
  formatNumber,
  shortenAddress,
} from '../utils/wardLogic';

interface ConsoleViewProps {
  ledger: RevenueLedgerEntry[];
  joinedParticipants: number;
  cohortCap: number;
  scansCompleted: number;
  onResetPreview: () => void;
}

type LedgerFilter = 'all' | 'membership' | 'genesis_claim';

const REVENUE_GOAL_USD = 15000;

export function ConsoleView({
  ledger,
  joinedParticipants,
  cohortCap,
  scansCompleted,
  onResetPreview,
}: ConsoleViewProps) {
  const [filter, setFilter] = useState<LedgerFilter>('all');

  const metrics = useMemo(() => computeFounderMetrics(ledger, REVENUE_GOAL_USD), [ledger]);
  const cohort = computeCohortProgress(joinedParticipants, cohortCap);

  const visibleLedger = useMemo(() => {
    if (filter === 'all') return ledger;
    return ledger.filter((entry) => entry.kind === filter);
  }, [ledger, filter]);

  const handleExportCsv = () => {
    const csv = buildLedgerCsv(visibleLedger);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'ward-revenue-ledger.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-10 pb-24">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-white/[0.08] pb-8">
        <div>
          <p className="text-xs text-zinc-400">
            Founder Revenue Console
            <span aria-hidden="true"> · </span>
            Illustrative treasury preview
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-100">
            Treasury & Cohort Performance
          </h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">
            Track exact-amount membership pass revenue ($299 Pro, $499 Founding, $1,499 Desk),
            joined cohort seats, and completed wallet scans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onResetPreview}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-white/[0.08] px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:border-[#d4af37]/60 hover:text-[#e6c968] transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Preview
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 rounded-md border border-white/[0.14] px-4 py-2.5 text-xs font-semibold text-zinc-100 hover:border-[#d4af37] hover:text-[#e6c968] transition-colors cursor-pointer whitespace-nowrap min-h-[42px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download CSV
          </button>
        </div>
      </header>

      {/* Revenue KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#27272a] rounded-xl border border-white/[0.08] bg-[#111114]">
        <div className="p-6">
          <p className="text-xs text-zinc-400">Total Pass Revenue</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#e6c968]">
            {formatCurrency(metrics.totalRevenueUsd)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {metrics.progressToMilestonePct}% of {formatCurrency(REVENUE_GOAL_USD)} target
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-zinc-400">Paid Memberships</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-zinc-100">
            {metrics.membershipSalesCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Avg. order {formatCurrency(metrics.averageOrderUsd)}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-zinc-400">Cohort Seats Filled</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-zinc-100">
            {formatNumber(joinedParticipants)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {cohort.remaining} remaining of {cohortCap}
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-zinc-400">Wallet Scans Run</p>
          <p className="mt-2 font-mono-tabular text-3xl font-semibold text-[#10b981]">
            {formatNumber(scansCompleted)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Across supported chains</p>
        </div>
      </section>

      {/* Tier Revenue Breakdown */}
      <section className="rounded-xl border border-white/[0.08] bg-[#111114] p-7 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            Revenue by Membership Tier
          </h2>
          <span className="font-mono-tabular text-xs text-zinc-400">
            Target: {formatCurrency(REVENUE_GOAL_USD)}
          </span>
        </div>

        <div className="space-y-5">
          {[
            { id: 'pro' as const, label: 'Shield Pro ($299/yr)', color: '#a1a1aa' },
            { id: 'founding' as const, label: 'Founding Shield ($499/yr)', color: '#d4af37' },
            { id: 'desk' as const, label: 'Desk Vault ($1,499/yr)', color: '#10b981' },
          ].map((row) => {
            const amount = metrics.revenueByTier[row.id];
            const count = metrics.countByTier[row.id];
            const share =
              metrics.totalRevenueUsd > 0
                ? (amount / metrics.totalRevenueUsd) * 100
                : 0;

            return (
              <div key={row.id} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-200">
                    {row.label}
                    <span aria-hidden="true" className="text-zinc-600"> · </span>
                    <span className="text-xs text-zinc-400">{count} sold</span>
                  </span>
                  <span className="font-mono-tabular font-medium text-zinc-100">
                    {formatCurrency(amount)}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: Math.max(0.01, share / 100) }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    style={{ transformOrigin: 'left', backgroundColor: row.color }}
                    className="h-full w-full"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Revenue Ledger */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-zinc-100">Activity Ledger</h2>

          <div
            role="tablist"
            aria-label="Filter revenue ledger"
            className="inline-flex items-center gap-1 rounded-lg bg-[#111114] p-1 border border-white/[0.06]"
          >
            {(
              [
                { id: 'all', label: 'All Entries' },
                { id: 'membership', label: 'Pass Sales' },
                { id: 'genesis_claim', label: 'Claims' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={filter === tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  filter === tab.id
                    ? 'bg-[#222229] text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#111114]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] text-xs text-zinc-400">
              <tr>
                <th className="px-5 py-3.5 font-medium">Entry</th>
                <th className="px-5 py-3.5 font-medium">Wallet</th>
                <th className="px-5 py-3.5 font-medium">Network</th>
                <th className="px-5 py-3.5 font-medium">Timestamp</th>
                <th className="px-5 py-3.5 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {visibleLedger.map((entry) => (
                <tr key={entry.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-zinc-100">{entry.label}</p>
                    <p className="font-mono-tabular text-xs text-zinc-500">
                      {shortenAddress(entry.txHash)}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 font-mono-tabular text-xs text-zinc-300">
                    {shortenAddress(entry.walletAddress)}
                  </td>
                  <td className="px-5 py-3.5 text-zinc-400">
                    {SUPPORTED_CHAINS[entry.chainId].name}
                  </td>
                  <td className="px-5 py-3.5 font-mono-tabular text-xs text-zinc-400">
                    {new Date(entry.createdAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono-tabular font-medium text-[#e6c968]">
                    {entry.amountUsd > 0 ? (
                      <span>
                        {formatCurrency(entry.amountUsd)}
                        {entry.paymentAmountLabel && (
                          <span className="block text-[11px] font-normal text-zinc-400">
                            {entry.paymentAmountLabel}
                          </span>
                        )}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
