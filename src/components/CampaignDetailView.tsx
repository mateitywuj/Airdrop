import { useState, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Flag,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SUPPORTED_CHAINS } from '../config/contracts';
import {
  computeCampaignTaskProgress,
  getCampaignStatusLabel,
} from '../utils/wardLogic';
import { ReportModal } from './ReportModal';
import type { AirdropCampaign } from '../types';

interface CampaignDetailViewProps {
  campaign: AirdropCampaign;
  saved: boolean;
  participating: boolean;
  completedTaskIds: string[];
  onBack: () => void;
  onToggleSave: (campaignId: string) => void;
  onToggleTask: (campaignId: string, taskId: string) => void;
  onStartParticipating: (campaignId: string) => void;
  onOpenClaimFlow: () => void;
  onOpenShield: () => void;
}

export function CampaignDetailView({
  campaign,
  saved,
  participating,
  completedTaskIds,
  onBack,
  onToggleSave,
  onToggleTask,
  onStartParticipating,
  onOpenClaimFlow,
  onOpenShield,
}: CampaignDetailViewProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const progress = computeCampaignTaskProgress(completedTaskIds, campaign.tasks.length);
  const chainName = SUPPORTED_CHAINS[campaign.chainId].name;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm text-[#a1a1aa] hover:text-[#f4f4f5] mb-6 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Explorer
      </button>

      {/* Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative rounded-2xl border border-white/[0.08] bg-[#111114] overflow-hidden mb-8"
      >
        <div className="relative h-56 sm:h-72 w-full overflow-hidden">
          <img
            src={campaign.imageUrl}
            alt={campaign.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover animate-cinema-breath"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <span className="absolute left-[18%] bottom-[20%] h-1.5 w-1.5 rounded-full bg-[#f5e2a4]/60 shadow-[0_0_10px_#d4af37] animate-mote-rise" style={{ '--mote-duration': '13s', '--mote-delay': '0s' } as CSSProperties} />
            <span className="absolute left-[58%] bottom-[12%] h-1 w-1 rounded-full bg-[#e6c968]/50 shadow-[0_0_8px_#d4af37] animate-mote-rise" style={{ '--mote-duration': '16s', '--mote-delay': '2.5s' } as CSSProperties} />
            <span className="absolute left-[82%] bottom-[28%] h-1.5 w-1.5 rounded-full bg-[#f5e2a4]/55 shadow-[0_0_10px_#d4af37] animate-mote-rise" style={{ '--mote-duration': '15s', '--mote-delay': '1.2s' } as CSSProperties} />
          </div>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/60 to-transparent"
          />

          <div className="absolute bottom-6 inset-x-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2.5 text-xs">
                <span className="px-2.5 py-1 rounded-md border border-[#d4af37]/35 bg-[#d4af37]/15 text-[#e6c968] font-medium">
                  {getCampaignStatusLabel(campaign.status)}
                </span>
                <span className="text-[#d4d4d8]">{chainName}</span>
                <span aria-hidden="true" className="text-[#71717a]">·</span>
                <span className="text-[#d4d4d8]">{campaign.category}</span>
                <span aria-hidden="true" className="text-[#71717a]">·</span>
                <span className="text-[#d4d4d8]">{campaign.rewardType}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-white flex items-center gap-2.5">
                {campaign.name}
                {campaign.verified && <CheckCircle2 className="w-6 h-6 text-[#d4af37]" />}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onToggleSave(campaign.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition cursor-pointer ${
                  saved
                    ? 'border-[#d4af37]/60 bg-[#d4af37]/20 text-white'
                    : 'border-white/[0.08] bg-[#09090b]/80 text-[#f4f4f5] hover:border-[#d4af37]/50'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                {saved ? 'Saved' : 'Save Campaign'}
              </button>

              {campaign.isFlagship ? (
                <button
                  type="button"
                  onClick={onOpenClaimFlow}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg ward-gold-btn text-sm font-semibold hover:brightness-110 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Check Eligibility
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartParticipating(campaign.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg ward-gold-btn text-sm font-semibold hover:brightness-110 transition cursor-pointer"
                >
                  {participating ? 'Tracking Active' : 'Start Participating'}
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-8">
          <section className="rounded-xl border border-white/[0.08] bg-[#17171c]/80 p-6">
            <h2 className="font-display text-lg font-semibold text-[#f4f4f5] mb-3">
              Campaign Overview
            </h2>
            <p className="text-sm text-[#d4d4d8] leading-relaxed">{campaign.overview}</p>
            {campaign.eligibility && (
              <div className="mt-4 pt-4 border-t border-white/[0.08]">
                <h3 className="text-xs font-mono-tabular uppercase tracking-wider text-[#a1a1aa] mb-1">
                  Eligibility Summary
                </h3>
                <p className="text-sm text-[#a1a1aa]">{campaign.eligibility}</p>
              </div>
            )}
          </section>

          {/* Interactive Task Checklist */}
          <section className="rounded-xl border border-white/[0.08] bg-[#17171c]/80 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                  Task Checklist
                </h2>
                <p className="text-xs text-[#a1a1aa] mt-0.5">
                  Check off completed steps to save your progress inside your Dashboard.
                </p>
              </div>
              <span className="font-mono-tabular text-sm font-semibold text-[#e6c968]">
                {progress.completed} / {progress.total} ({progress.percent}%)
              </span>
            </div>

            <div className="h-2 rounded-full bg-[#09090b] overflow-hidden mb-5">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress.percent}%` }}
                transition={{ duration: 0.35 }}
                className="h-full bg-gradient-to-r from-[#b89222] via-[#d4af37] to-[#f0d77b]"
              />
            </div>

            <div className="space-y-3">
              {campaign.tasks.map((task) => {
                const done = completedTaskIds.includes(task.id);
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onToggleTask(campaign.id, task.id)}
                    className={`w-full text-left flex items-start gap-3.5 p-4 rounded-xl border transition-all cursor-pointer ${
                      done
                        ? 'border-emerald-500/35 bg-emerald-500/8'
                        : 'border-white/[0.08] bg-[#111114] hover:border-[#d4af37]/45'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#71717a] shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-sm font-medium ${
                            done ? 'text-emerald-200 line-through decoration-emerald-400/60' : 'text-[#f4f4f5]'
                          }`}
                        >
                          {task.title}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#a1a1aa]">
                          <Clock className="w-3 h-3" />
                          ~{task.estimatedMinutes} min
                        </span>
                      </div>
                      <p className="text-xs text-[#a1a1aa] mt-1 leading-relaxed">
                        {task.detail}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-white/[0.08] bg-[#17171c]/85 p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold text-[#f4f4f5] uppercase tracking-wider">
              Campaign Details
            </h3>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-[#a1a1aa]">Reward</dt>
                <dd className="text-[#f4f4f5] font-medium text-right">{campaign.rewardSummary}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#a1a1aa]">Deadline</dt>
                <dd className="text-[#f4f4f5] text-right">{campaign.deadlineLabel}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#a1a1aa]">Network</dt>
                <dd className="text-[#f4f4f5] text-right">{chainName}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#a1a1aa]">Community</dt>
                <dd className="text-[#f4f4f5] text-right">{campaign.participantsLabel}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#a1a1aa]">Social</dt>
                <dd className="text-[#e6c968] text-right">{campaign.socialLabel}</dd>
              </div>
            </dl>

            <a
              href={campaign.officialUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.08] bg-[#111114] hover:border-[#d4af37]/50 text-xs font-medium text-[#f4f4f5] transition"
            >
              Visit Official Portal
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="rounded-xl border border-[#d4af37]/30 bg-[#111114] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#d4af37]" />
              <h3 className="font-display text-sm font-semibold text-[#f4f4f5]">
                Security Check · {campaign.securityGrade}
              </h3>
            </div>
            <p className="text-xs text-[#a1a1aa] leading-relaxed">
              {campaign.verificationNote}
            </p>
            <button
              type="button"
              onClick={onOpenShield}
              className="w-full px-4 py-2 rounded-lg border border-[#d4af37]/35 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 text-xs font-medium text-[#e6c968] transition cursor-pointer"
            >
              Scan Wallet Approvals
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.08] bg-transparent hover:border-rose-500/40 hover:text-rose-300 text-xs font-medium text-[#a1a1aa] transition cursor-pointer"
          >
            <Flag className="w-3.5 h-3.5" />
            Report Suspicious or Outdated Listing
          </button>
        </aside>
      </div>

      <ReportModal
        campaign={campaign}
        open={reportOpen}
        onClose={() => setReportOpen(false)}
      />
    </div>
  );
}
