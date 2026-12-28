import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { SUPPORTED_CHAINS } from '../config/contracts';
import type { TokenApproval, WalletSession } from '../types';
import { computeSecurityScore, formatCurrency, shortenAddress } from '../utils/wardLogic';
import { StagedProgress, type StagedPhase } from './StagedProgress';

const SCAN_PHASES: StagedPhase[] = [
  {
    label: 'Indexing active EVM chains',
    detail: 'Checking Base, Ethereum, and Arbitrum approval logs for your wallet.',
    durationMs: 650,
  },
  {
    label: 'Fetching ERC-20 spender allowances',
    detail: 'Reading open unlimited approvals and standing stablecoin permissions.',
    durationMs: 800,
  },
  {
    label: 'Scoring contract risk exposure',
    detail: 'Weighing spender activity, age, and estimated token balance exposure.',
    durationMs: 800,
  },
  {
    label: 'Finalizing revoke queue',
    detail: 'Ranking stale or high-risk permissions for one-click cleanup.',
    durationMs: 700,
  },
];

interface ShieldViewProps {
  wallet: WalletSession | null;
  approvals: TokenApproval[];
  lastScanAt: string | null;
  onOpenWalletModal: () => void;
  onRunScan: () => void;
  onRevokeApproval: (approvalId: string) => void;
}

type ApprovalFilter = 'all' | 'high' | 'active' | 'revoked';

export function ShieldView({
  wallet,
  approvals,
  lastScanAt,
  onOpenWalletModal,
  onRunScan,
  onRevokeApproval,
}: ShieldViewProps) {
  const [scanPhase, setScanPhase] = useState<number | null>(null);
  const [scanCycle, setScanCycle] = useState(0);
  const [filter, setFilter] = useState<ApprovalFilter>('all');
  const timersRef = useRef<number[]>([]);

  const scanning = scanPhase !== null;

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const summary = useMemo(() => computeSecurityScore(approvals), [approvals]);

  const filteredApprovals = useMemo(() => {
    if (filter === 'high') return approvals.filter((a) => !a.revoked && a.risk === 'high');
    if (filter === 'active') return approvals.filter((a) => !a.revoked);
    if (filter === 'revoked') return approvals.filter((a) => a.revoked);
    return approvals;
  }, [approvals, filter]);

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset = ringCircumference * (1 - summary.score / 100);
  const scoreColor =
    summary.grade === 'Strong'
      ? '#10b981'
      : summary.grade === 'Caution'
      ? '#d4af37'
      : '#f87171';

  const handleScanClick = () => {
    if (!wallet) {
      onOpenWalletModal();
      return;
    }
    if (scanning) return;
    clearTimers();
    setScanPhase(0);
    setScanCycle((prev) => prev + 1);
    let elapsed = 0;
    SCAN_PHASES.forEach((phase, idx) => {
      elapsed += phase.durationMs;
      const isLast = idx === SCAN_PHASES.length - 1;
      const id = window.setTimeout(() => {
        if (isLast) {
          onRunScan();
          setScanPhase(null);
        } else {
          setScanPhase(idx + 1);
        }
      }, elapsed);
      timersRef.current.push(id);
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-10 pb-24">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-white/[0.08] pb-8">
        <div>
          <p className="text-xs text-zinc-400">
            Wallet Shield
            <span aria-hidden="true"> · </span>
            {wallet ? shortenAddress(wallet.address) : 'No wallet connected'}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-100">
            Approval Scanner & Revoke Queue
          </h1>
          <p className="mt-2 max-w-xl text-sm text-zinc-400">
            Scan connected contracts for open unlimited allowances and revoke stale spenders with
            one transaction.
          </p>
        </div>

        <button
          type="button"
          onClick={handleScanClick}
          disabled={scanning}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#d4af37] px-5 py-3 text-sm font-semibold text-[#09090b] hover:bg-[#e6c968] disabled:opacity-70 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
        >
          <RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} aria-hidden="true" />
          {scanning ? 'Scanning Approvals...' : wallet ? 'Run Deep Scan' : 'Connect Wallet to Scan'}
        </button>
      </header>

      {/* Score Summary Band */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111114] p-7 flex items-center gap-7">
          <div className="relative h-32 w-32 shrink-0">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="70"
                cy="70"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="8"
              />
              <motion.circle
                cx="70"
                cy="70"
                r={ringRadius}
                fill="none"
                stroke={scoreColor}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                initial={{ strokeDashoffset: ringCircumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono-tabular text-3xl font-semibold text-white">
                {summary.score}
              </span>
              <span className="text-[11px] text-zinc-400">out of 100</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="text-xs text-zinc-400">Wallet Hygiene Status</p>
            <h2 className="font-display text-2xl font-semibold" style={{ color: scoreColor }}>
              {summary.grade}
            </h2>
            <p className="text-xs leading-relaxed text-zinc-400">
              {lastScanAt
                ? `Last scanned ${new Date(lastScanAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`
                : 'Preview approval snapshot loaded. Run a deep scan to refresh.'}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#27272a] rounded-xl border border-white/[0.08] bg-[#111114]">
          <div className="p-6 flex flex-col justify-between">
            <p className="text-xs text-zinc-400">Open Allowances</p>
            <p className="mt-4 font-mono-tabular text-3xl font-semibold text-zinc-100">
              {summary.activeCount}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Across EVM networks</p>
          </div>
          <div className="p-6 flex flex-col justify-between">
            <p className="text-xs text-zinc-400">High-Risk Spenders</p>
            <p className="mt-4 font-mono-tabular text-3xl font-semibold text-red-400">
              {summary.highRiskCount}
            </p>
            <p className="mt-1 text-xs text-zinc-500">Unlimited permissions</p>
          </div>
          <div className="p-6 flex flex-col justify-between">
            <p className="text-xs text-zinc-400">Estimated Exposure</p>
            <p className="mt-4 font-mono-tabular text-3xl font-semibold text-[#e6c968]">
              {formatCurrency(summary.exposureUsd)}
            </p>
            <p className="mt-1 text-xs text-zinc-500">At-risk token balance</p>
          </div>
        </div>
      </section>

      {scanPhase !== null && (
        <section className="rounded-xl border border-[#10b981]/30 bg-[#0d1412] p-5">
          <StagedProgress phases={SCAN_PHASES} activeIndex={scanPhase} tone="emerald" />
        </section>
      )}

      {/* Filter Bar + Approval Table with Optical Scan Sweep */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter token approvals"
            className="inline-flex items-center gap-1 rounded-lg bg-[#111114] p-1 border border-white/[0.06]"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'high', label: 'High Risk' },
                { id: 'active', label: 'Active' },
                { id: 'revoked', label: 'Revoked' },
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

          <p className="text-xs text-zinc-500">
            Showing {filteredApprovals.length} of {approvals.length} contract permissions
          </p>
        </div>

        <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111114]">
          {/* Rare optical specular laser scan sweep */}
          {scanning && (
            <div
              key={scanCycle}
              aria-hidden="true"
              className="animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-transparent via-[#d4af37]/24 to-[#f3dc92]/15 border-b border-[#f5e2a4]/90 shadow-[0_6px_24px_rgba(212,175,55,0.45)]"
            />
          )}

          {filteredApprovals.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <ShieldCheck className="mx-auto h-7 w-7 text-[#10b981]" aria-hidden="true" />
              <p className="font-display text-lg font-medium text-zinc-100">
                No approvals match this filter
              </p>
              <p className="text-sm text-zinc-400">
                Your wallet hygiene looks clean under this selection.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] text-xs text-zinc-400">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Spender Contract</th>
                    <th className="px-5 py-3.5 font-medium">Asset</th>
                    <th className="px-5 py-3.5 font-medium">Network</th>
                    <th className="px-5 py-3.5 font-medium text-right">Allowance</th>
                    <th className="px-5 py-3.5 font-medium">Risk Assessment</th>
                    <th className="px-5 py-3.5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredApprovals.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-medium text-zinc-100">{item.spenderName}</p>
                        <p className="font-mono-tabular text-xs text-zinc-500">
                          {shortenAddress(item.spenderAddress)}
                        </p>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-medium text-zinc-200">{item.tokenSymbol}</span>
                      </td>
                      <td className="px-5 py-4 text-zinc-400">
                        {SUPPORTED_CHAINS[item.chainId].name}
                      </td>
                      <td className="px-5 py-4 text-right font-mono-tabular text-zinc-200">
                        {item.allowanceLabel}
                      </td>
                      <td className="px-5 py-4">
                        {item.revoked ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10b981]">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Cleared
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              item.risk === 'high'
                                ? 'text-red-400'
                                : item.risk === 'medium'
                                ? 'text-amber-400'
                                : 'text-zinc-300'
                            }`}
                          >
                            {item.risk === 'high' && (
                              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {item.risk === 'high'
                              ? 'High risk'
                              : item.risk === 'medium'
                              ? 'Review'
                              : 'Low risk'}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {item.revoked ? (
                          <span className="text-xs text-zinc-500">Revoked</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onRevokeApproval(item.id)}
                            className="rounded-md border border-white/[0.14] px-3.5 py-1.5 text-xs font-medium text-zinc-100 hover:border-[#d4af37] hover:text-[#e6c968] transition-colors cursor-pointer whitespace-nowrap min-h-[34px]"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
