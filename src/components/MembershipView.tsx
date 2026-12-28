import { useState } from 'react';
import { Check, CheckCircle2, ShieldCheck } from 'lucide-react';
import type { MembershipTier, MembershipTierId, WalletSession } from '../types';
import { formatCurrency, formatExactApproval, formatNumber } from '../utils/wardLogic';
import { MetallicPassCard } from './MetallicPassCard';

interface MembershipViewProps {
  tiers: MembershipTier[];
  wallet: WalletSession | null;
  activeTierId: MembershipTierId | null;
  joinedParticipants: number;
  cohortCap: number;
  onSelectTierForContract: (tier: MembershipTier) => void;
}

export function MembershipView({
  tiers,
  wallet,
  activeTierId,
  joinedParticipants,
  cohortCap,
  onSelectTierForContract,
}: MembershipViewProps) {
  const [previewTierId, setPreviewTierId] = useState<MembershipTierId>('founding');
  const previewTier = tiers.find((t) => t.id === previewTierId) ?? tiers[1];

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 space-y-14 pb-24">
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border-b border-white/[0.08] pb-12">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs text-[#e6c968]">
            Opt-In Membership Contract
            <span aria-hidden="true" className="text-zinc-500"> · </span>
            <span className="text-zinc-400">Separate exact-amount payment</span>
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-100 text-balance">
            Choose protection and monthly cohort access on clear terms.
          </h1>
          <p className="text-sm leading-relaxed text-zinc-400 max-w-lg">
            Your membership fee is paid separately in USDC, USDT, or ETH using a single exact-amount approval.
            We never deduct from your claimed tokens, never request unlimited spending, and you can
            opt out anytime before approving.
          </p>
          <p className="text-xs text-zinc-500 leading-relaxed max-w-lg">
            Monthly member reward drops come from a capped utility pool and fluctuate by participation —
            they are not guaranteed cash returns.
          </p>
        </div>

        <div className="lg:col-span-6">
          <MetallicPassCard
            tierId={previewTier.id}
            tierName={previewTier.name}
            priceLabel={`${formatCurrency(previewTier.priceUsd)} / yr`}
            walletAddress={wallet?.address}
            cohortJoined={joinedParticipants}
            cohortCap={cohortCap}
            active={activeTierId === previewTier.id}
          />
        </div>
      </header>

      {/* Tier Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {tiers.map((tier) => {
          const isCurrent = activeTierId === tier.id;
          const isPreviewed = previewTierId === tier.id;

          return (
            <div
              key={tier.id}
              onMouseEnter={() => setPreviewTierId(tier.id)}
              onFocus={() => setPreviewTierId(tier.id)}
              className={`flex flex-col justify-between rounded-xl border p-7 transition-colors bg-[#111114] ${
                tier.featured || isPreviewed
                  ? 'border-[#d4af37]/55'
                  : 'border-white/[0.08] hover:border-white/[0.2]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-zinc-100">
                      {tier.name}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">{tier.subtitle}</p>
                  </div>
                  {tier.featured && (
                    <span className="text-xs font-medium text-[#e6c968]">Flagship</span>
                  )}
                </div>

                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-mono-tabular text-4xl font-semibold text-white">
                    {formatCurrency(tier.priceUsd)}
                  </span>
                  <span className="text-xs text-zinc-400">/ year</span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  Exact approval: <span className="font-mono-tabular text-zinc-300">{formatExactApproval(tier.priceUsd, 'USDC')}</span>
                </p>

                <dl className="mt-6 grid grid-cols-2 gap-3 border-y border-white/[0.08] py-4 text-xs">
                  <div>
                    <dt className="text-zinc-500">Protected wallets</dt>
                    <dd className="mt-1 font-medium text-zinc-200">{tier.walletLimit}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-500">Genesis grant</dt>
                    <dd className="mt-1 font-mono-tabular font-medium text-[#e6c968]">
                      {formatNumber(tier.genesisGrantTokens)} WARD
                    </dd>
                  </div>
                </dl>

                <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#10b981]" aria-hidden="true" />
                      <span className="leading-snug">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-4">
                {isCurrent ? (
                  <div className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-[#10b981]/40 bg-[#10b981]/10 px-4 py-3 text-xs font-semibold text-[#10b981] min-h-[44px]">
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    Active Membership
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewTierId(tier.id);
                      onSelectTierForContract(tier);
                    }}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-md px-4 py-3 text-xs font-semibold transition-colors cursor-pointer min-h-[44px] ${
                      tier.featured
                        ? 'bg-[#d4af37] text-[#09090b] hover:bg-[#e6c968]'
                        : 'border border-white/[0.14] text-zinc-100 hover:border-[#d4af37] hover:text-[#e6c968]'
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Review Contract ({formatCurrency(tier.priceUsd)})
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
