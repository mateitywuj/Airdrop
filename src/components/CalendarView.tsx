import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, CalendarDays, Clock, Sparkles, Camera, Megaphone } from 'lucide-react';
import { SUPPORTED_CHAINS } from '../config/contracts';
import { filterAndGroupCalendarEvents } from '../utils/wardLogic';
import type { AirdropCampaign, CalendarEvent, CalendarEventType, ChainId } from '../types';

interface CalendarViewProps {
  events: CalendarEvent[];
  campaigns: AirdropCampaign[];
  onOpenCampaign: (campaignId: string) => void;
}

const EVENT_META: Record<
  CalendarEventType,
  { label: string; colorClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  claim_live: {
    label: 'Claim Live',
    colorClass: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10',
    icon: Sparkles,
  },
  snapshot: {
    label: 'Snapshot',
    colorClass: 'text-[#e6c968] border-[#d4af37]/30 bg-[#d4af37]/10',
    icon: Camera,
  },
  deadline: {
    label: 'Deadline',
    colorClass: 'text-amber-300 border-amber-500/30 bg-amber-500/10',
    icon: Clock,
  },
  announcement: {
    label: 'Announcement',
    colorClass: 'text-[#e6c968] border-[#d4af37]/30 bg-[#d4af37]/10',
    icon: Megaphone,
  },
};

export function CalendarView({ events, campaigns, onOpenCampaign }: CalendarViewProps) {
  const [typeFilter, setTypeFilter] = useState<CalendarEventType | 'all'>('all');
  const [chainFilter, setChainFilter] = useState<ChainId | 'all'>('all');

  const grouped = useMemo(
    () => filterAndGroupCalendarEvents(events, typeFilter, chainFilter),
    [events, typeFilter, chainFilter]
  );

  const campaignIds = useMemo(() => new Set(campaigns.map((c) => c.id)), [campaigns]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]"
      >
        <div>
          <p className="text-xs font-mono-tabular uppercase tracking-[0.18em] text-[#d4af37] mb-2">
            Schedule &amp; Milestones
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f4f4f5] tracking-tight">
            Airdrop Calendar
          </h1>
          <p className="text-sm sm:text-base text-[#a1a1aa] mt-2 max-w-2xl">
            Track upcoming snapshot captures, active claim windows, submission deadlines, and verified project announcements across supported networks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['all', 'All Events'],
              ['claim_live', 'Claim Live'],
              ['snapshot', 'Snapshots'],
              ['deadline', 'Deadlines'],
              ['announcement', 'Announcements'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setTypeFilter(value)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                typeFilter === value
                  ? 'border-[#d4af37]/60 bg-[#d4af37]/18 text-[#f4f4f5]'
                  : 'border-white/[0.08] bg-[#111114] text-[#a1a1aa] hover:text-[#f4f4f5] hover:border-white/[0.18]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </motion.div>

      <div className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div className="flex items-center gap-2 text-xs text-[#a1a1aa]">
          <CalendarDays className="w-4 h-4 text-[#d4af37]" />
          <span className="font-mono-tabular">
            {grouped.reduce((sum, g) => sum + g.events.length, 0)} scheduled dates
          </span>
        </div>

        <div className="flex items-center gap-2">
          {(['all', 'base', 'ethereum', 'arbitrum'] as const).map((chain) => (
            <button
              key={chain}
              type="button"
              onClick={() => setChainFilter(chain)}
              className={`px-3 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                chainFilter === chain
                  ? 'bg-[#d4af37]/20 text-[#e6c968] border border-[#d4af37]/40'
                  : 'text-[#a1a1aa] hover:text-[#f4f4f5] border border-transparent hover:border-white/[0.08]'
              }`}
            >
              {chain === 'all' ? 'All Chains' : SUPPORTED_CHAINS[chain].name}
            </button>
          ))}
        </div>
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-12 text-center mt-4">
          <CalendarDays className="w-8 h-8 text-[#d4af37]/60 mx-auto mb-3" />
          <p className="font-display text-lg font-semibold text-[#f4f4f5]">
            No milestones match those filters
          </p>
          <p className="text-sm text-[#a1a1aa] mt-1">
            Switch back to All Events or All Chains to view upcoming deadlines.
          </p>
        </div>
      ) : (
        <div className="space-y-10 mt-2">
          {grouped.map((group) => (
            <section key={group.monthLabel}>
              <h2 className="font-display text-lg font-semibold text-[#f4f4f5] mb-4 flex items-center gap-3">
                <span>{group.monthLabel}</span>
                <span className="h-px flex-1 bg-[#27272a]" />
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.events.map((evt) => {
                  const meta = EVENT_META[evt.type];
                  const Icon = meta.icon;
                  const dt = new Date(`${evt.dateIso}T00:00:00Z`);
                  const dayNum = Number.isNaN(dt.getTime())
                    ? '--'
                    : String(dt.getUTCDate()).padStart(2, '0');
                  const monthShort = Number.isNaN(dt.getTime())
                    ? 'TBD'
                    : dt.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
                  const canOpen = campaignIds.has(evt.campaignId);

                  return (
                    <motion.article
                      key={evt.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="group rounded-xl border border-white/[0.08] bg-[#17171c]/85 hover:border-[#d4af37]/45 p-5 transition-all flex gap-4"
                    >
                      <div className="shrink-0 w-14 h-16 rounded-lg border border-white/[0.08] bg-[#09090b] flex flex-col items-center justify-center">
                        <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#a1a1aa]">
                          {monthShort}
                        </span>
                        <span className="font-display text-xl font-bold text-[#f4f4f5] tabular-nums leading-tight">
                          {dayNum}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-medium ${meta.colorClass}`}
                            >
                              <Icon className="w-3 h-3" />
                              {meta.label}
                            </span>
                            <span className="text-[11px] text-[#a1a1aa]">
                              {SUPPORTED_CHAINS[evt.chainId].name}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-semibold text-[#f4f4f5] leading-snug">
                            {evt.title}
                          </h3>
                          <p className="text-xs text-[#a1a1aa] mt-1 leading-relaxed">
                            {evt.summary}
                          </p>
                        </div>

                        {canOpen && (
                          <div className="mt-3 pt-3 border-t border-white/[0.08] flex items-center justify-between">
                            <span className="text-xs text-[#a1a1aa]">{evt.projectName}</span>
                            <button
                              type="button"
                              onClick={() => onOpenCampaign(evt.campaignId)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#e6c968] hover:text-white transition-colors cursor-pointer"
                            >
                              View campaign
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
