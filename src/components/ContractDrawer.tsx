import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';
import {
  ETH_REFERENCE_USD,
  PAYMENT_ASSETS,
  SUPPORTED_CHAINS,
  isLiveContractConfigured,
} from '../config/contracts';
import type { MembershipTier, PaymentAsset, WalletSession } from '../types';
import { computeAssetQuote, formatNumber, shortenAddress } from '../utils/wardLogic';
import { StagedProgress, type StagedPhase } from './StagedProgress';

interface ContractDrawerProps {
  tier: MembershipTier | null;
  wallet: WalletSession | null;
  onClose: () => void;
  onNeedWallet: () => void;
  onConfirmPurchase: (
    tier: MembershipTier,
    asset: PaymentAsset,
    paymentAmountLabel: string
  ) => void;
}

type Step = 'review' | 'approving' | 'sealed';

export function ContractDrawer({
  tier,
  wallet,
  onClose,
  onNeedWallet,
  onConfirmPurchase,
}: ContractDrawerProps) {
  const [step, setStep] = useState<Step>('review');
  const [accepted, setAccepted] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<PaymentAsset>('USDC');
  const [phaseIndex, setPhaseIndex] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    clearTimers();
    if (tier) {
      setStep('review');
      setAccepted(false);
      setSelectedAsset('USDC');
      setPhaseIndex(0);
    }
    return () => clearTimers();
  }, [tier]);

  const chainConfig = wallet ? SUPPORTED_CHAINS[wallet.chainId] : SUPPORTED_CHAINS.base;
  const liveContractsReady = wallet ? isLiveContractConfigured(wallet.chainId) : false;

  const quote = useMemo(
    () => computeAssetQuote(tier?.priceUsd ?? 0, selectedAsset, ETH_REFERENCE_USD),
    [tier?.priceUsd, selectedAsset]
  );

  const approvalPhases: StagedPhase[] = useMemo(
    () => [
      {
        label: `Locking ${quote.formatted} quote`,
        detail: `Validating exact ${selectedAsset} amount with zero slippage buffer hidden.`,
        durationMs: 750,
      },
      {
        label: 'Preparing exact-amount request',
        detail: quote.isNative
          ? `Building single native ${selectedAsset} transfer payload on ${chainConfig.name}.`
          : `Scoping ERC-20 allowance strictly to ${quote.formatted} on ${chainConfig.name}.`,
        durationMs: 850,
      },
      {
        label: `Confirming settlement on ${chainConfig.name}`,
        detail: 'Waiting for receipt finality from WARD Settlement Contract.',
        durationMs: 1050,
      },
      {
        label: 'Activating pass & Genesis grant',
        detail: 'Updating your membership status and unlocking your opening bonus.',
        durationMs: 750,
      },
    ],
    [quote.formatted, quote.isNative, selectedAsset, chainConfig.name]
  );

  const handleApprove = () => {
    if (!tier || !accepted) return;
    if (!wallet) {
      onNeedWallet();
      return;
    }
    clearTimers();
    setPhaseIndex(0);
    setStep('approving');

    let elapsed = 0;
    approvalPhases.forEach((phase, idx) => {
      elapsed += phase.durationMs;
      const isLast = idx === approvalPhases.length - 1;
      const timerId = window.setTimeout(() => {
        if (isLast) {
          onConfirmPurchase(tier, selectedAsset, quote.formatted);
          setStep('sealed');
        } else {
          setPhaseIndex(idx + 1);
        }
      }, elapsed);
      timersRef.current.push(timerId);
    });
  };

  return (
    <AnimatePresence>
      {tier && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contract-drawer-title"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={step === 'approving' ? undefined : onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 310, damping: 32 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col justify-between border-l border-white/[0.08] bg-[#0e0e11] p-6 sm:p-8 overflow-y-auto"
          >
            <div>
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
                <div>
                  <p className="text-xs text-zinc-400">
                    Membership Contract
                    <span aria-hidden="true"> · </span>
                    Exact-Amount Approval
                  </p>
                  <h2 id="contract-drawer-title" className="mt-1 font-display text-2xl font-semibold text-zinc-100">
                    {tier.name}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={step === 'approving'}
                  aria-label="Close contract summary"
                  className="rounded-md p-2 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Step progress rail */}
              <div className="mt-5 grid grid-cols-3 gap-2 text-xs">
                {[
                  { id: 'review', label: '01. Review Terms' },
                  { id: 'approving', label: '02. Exact Approval' },
                  { id: 'sealed', label: '03. Pass Active' },
                ].map((item, idx) => {
                  const activeIndex = step === 'review' ? 0 : step === 'approving' ? 1 : 2;
                  const done = idx <= activeIndex;
                  return (
                    <div key={item.id}>
                      <div className="h-[2px] w-full bg-white/[0.08] overflow-hidden">
                        <motion.div
                          initial={false}
                          animate={{ scaleX: done ? 1 : 0 }}
                          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                          style={{ transformOrigin: 'left' }}
                          className={`h-full w-full ${step === 'sealed' ? 'bg-[#10b981]' : 'bg-[#d4af37]'}`}
                        />
                      </div>
                      <p className={`mt-2 ${done ? 'text-zinc-100' : 'text-zinc-500'}`}>{item.label}</p>
                    </div>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                {step === 'review' && (
                  <motion.div
                    key="step-review"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                    className="mt-6 space-y-5"
                  >
                    {/* Payment asset selector */}
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <p className="text-xs font-medium text-zinc-300">Pay with asset</p>
                        <p className="text-[11px] text-zinc-500">{quote.rateNote}</p>
                      </div>
                      <div role="radiogroup" aria-label="Select payment asset" className="grid grid-cols-3 gap-2">
                        {PAYMENT_ASSETS.map((asset) => {
                          const active = selectedAsset === asset.symbol;
                          return (
                            <button
                              key={asset.symbol}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setSelectedAsset(asset.symbol)}
                              className={`rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                                active
                                  ? 'border-[#d4af37] bg-[#d4af37]/[0.1] text-zinc-100'
                                  : 'border-white/[0.08] bg-[#111114] text-zinc-300 hover:border-white/[0.24]'
                              }`}
                            >
                              <span className="block font-display text-sm font-semibold">
                                {asset.symbol}
                              </span>
                              <span className="block text-[11px] text-zinc-400 truncate">
                                {asset.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <dl className="divide-y divide-[#27272a] border-y border-white/[0.08] text-sm">
                      <div className="flex items-center justify-between py-3">
                        <dt className="text-zinc-400">Separate membership fee</dt>
                        <dd className="font-mono-tabular font-semibold text-[#e6c968]">
                          {quote.formatted}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <dt className="text-zinc-400">
                          {quote.isNative ? 'Exact transfer value' : 'Allowance requested'}
                        </dt>
                        <dd className="font-mono-tabular text-zinc-100">
                          {quote.formatted} (one-time)
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <dt className="text-zinc-400">Unlimited spending approval</dt>
                        <dd className="text-[#10b981] font-medium">Never requested</dd>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <dt className="text-zinc-400">Immediate Genesis grant</dt>
                        <dd className="font-mono-tabular text-zinc-100">
                          {formatNumber(tier.genesisGrantTokens)} WARD
                        </dd>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <dt className="text-zinc-400">Network</dt>
                        <dd className="text-zinc-100">{chainConfig.name}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-4 py-3">
                        <dt className="text-zinc-400 shrink-0">Settlement contract</dt>
                        <dd className="text-xs font-medium text-zinc-200 text-right">
                          WARD Settlement Contract
                        </dd>
                      </div>
                    </dl>

                    <div className="space-y-2 text-xs leading-relaxed text-zinc-400">
                      <p>
                        Only the single asset you select is requested — never other tokens in your
                        wallet. When live contracts are connected, other ERC-20 tokens can be routed
                        via an on-chain swap quote with your explicit confirmation first.
                      </p>
                      {!liveContractsReady && (
                        <p className="text-zinc-300">
                          Running in preview settlement mode — your wallet will prompt on-chain once
                          live contracts and your treasury address are connected.
                        </p>
                      )}
                    </div>

                    <label className="flex items-start gap-3 rounded-lg border border-white/[0.08] bg-[#111114] p-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={accepted}
                        onChange={(e) => setAccepted(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#d4af37] cursor-pointer"
                      />
                      <span className="text-xs leading-relaxed text-zinc-200">
                        I confirm this opt-in approval for exactly{' '}
                        <strong className="font-mono-tabular text-zinc-100">
                          {quote.formatted}
                        </strong>{' '}
                        ({tier.priceUsd.toLocaleString('en-US')} USD reference) and can decline or
                        leave anytime with zero charge.
                      </span>
                    </label>
                  </motion.div>
                )}

                {step === 'approving' && (
                  <motion.div
                    key="step-approving"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="mt-12 space-y-8"
                  >
                    <div className="flex flex-col items-center text-center">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }}
                        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/[0.08] border-t-[#d4af37]"
                      >
                        <Lock className="h-5 w-5 text-[#d4af37]" aria-hidden="true" />
                      </motion.div>
                      <h3 className="mt-5 font-display text-xl font-semibold text-zinc-100">
                        Processing exact-amount settlement
                      </h3>
                      <p className="mt-1.5 max-w-xs text-sm text-zinc-400">
                        {quote.formatted} on {chainConfig.name} for{' '}
                        {wallet ? shortenAddress(wallet.address) : 'your wallet'}.
                      </p>
                    </div>

                    <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-5">
                      <StagedProgress phases={approvalPhases} activeIndex={phaseIndex} />
                    </div>
                  </motion.div>
                )}

                {step === 'sealed' && (
                  <motion.div
                    key="step-sealed"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 28 }}
                    className="mt-10 space-y-6"
                  >
                    <div className="flex items-center gap-3 text-[#10b981]">
                      <CheckCircle2 className="h-7 w-7 shrink-0" aria-hidden="true" />
                      <div>
                        <h3 className="font-display text-xl font-semibold text-zinc-100">
                          {tier.name} is active
                        </h3>
                        <p className="text-xs text-zinc-400">
                          Exact-amount settlement completed and logged in the console ledger.
                        </p>
                      </div>
                    </div>

                    <div className="rounded-lg border border-white/[0.08] bg-[#111114] p-5 space-y-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400">Settled asset</span>
                        <span className="font-mono-tabular text-zinc-100">{quote.formatted}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400">Genesis allocation ready</span>
                        <span className="font-mono-tabular text-[#e6c968]">
                          {formatNumber(tier.genesisGrantTokens)} WARD
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-zinc-400">Protection scope</span>
                        <span className="text-zinc-100">{tier.walletLimit}</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-8 border-t border-white/[0.08] pt-5">
              {step === 'review' && (
                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-md border border-white/[0.14] px-4 py-3 text-xs font-semibold text-zinc-200 hover:border-white/[0.3] cursor-pointer min-h-[44px]"
                  >
                    Decline and Leave
                  </button>
                  <button
                    type="button"
                    disabled={!accepted}
                    onClick={handleApprove}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-[#d4af37] px-4 py-3 text-xs font-semibold text-[#09090b] hover:bg-[#e6c968] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-h-[44px]"
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    {wallet ? `Approve ${quote.formatted}` : 'Connect Wallet to Approve'}
                  </button>
                </div>
              )}
              {step === 'sealed' && (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full rounded-md bg-[#d4af37] px-4 py-3 text-xs font-semibold text-[#09090b] hover:bg-[#e6c968] cursor-pointer min-h-[44px]"
                >
                  Done
                </button>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
