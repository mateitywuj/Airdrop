import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { useAuth } from './FirebaseProvider';
import { submitCampaignReportInDb } from '../services/wardDb';
import { validateReportDetails } from '../utils/wardLogic';
import type { AirdropCampaign, ReportReason } from '../types';

const REASONS: ReportReason[] = [
  'Phishing / Scam link',
  'Outdated deadline',
  'Broken task link',
  'Inaccurate reward info',
  'Other',
];

interface ReportModalProps {
  campaign: AirdropCampaign | null;
  open: boolean;
  onClose: () => void;
}

export function ReportModal({ campaign, open, onClose }: ReportModalProps) {
  const { user, signInWithGoogle } = useAuth();
  const [reason, setReason] = useState<ReportReason>('Phishing / Scam link');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleClose = () => {
    setError(null);
    setSubmitted(false);
    setDetails('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaign) return;
    if (!user) {
      setError('Sign in with Google to submit a verified report.');
      return;
    }
    const check = validateReportDetails(details);
    if (!check.valid) {
      setError(check.error || 'Please add more details.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitCampaignReportInDb({
        campaignId: campaign.id,
        campaignName: campaign.name,
        user,
        reason,
        details,
      });
      setSubmitted(true);
    } catch {
      setError('Could not submit report right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && campaign && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report campaign"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="w-full max-w-lg rounded-xl border border-white/[0.08] bg-[#111114] shadow-[0_28px_80px_-24px_rgba(0,0,0,0.9)] overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-4 h-4 text-[#d4af37]" />
                <h2 className="font-display text-base font-semibold text-[#f4f4f5]">
                  Report {campaign.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 rounded-lg text-[#a1a1aa] hover:text-[#f4f4f5] hover:bg-[#17171c] transition-colors cursor-pointer"
                aria-label="Close report modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              {submitted ? (
                <div className="py-6 text-center">
                  <div className="w-11 h-11 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto mb-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#f4f4f5]">
                    Report received
                  </h3>
                  <p className="text-sm text-[#a1a1aa] mt-1.5 max-w-sm mx-auto">
                    Thank you for helping keep WARD accurate. Our moderation queue has logged this report for review.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-5 px-5 py-2.5 rounded-lg bg-[#d4af37] hover:bg-[#e6c968] text-[#09090b] text-sm font-medium transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : !user ? (
                <div className="py-4 text-center space-y-4">
                  <div className="w-11 h-11 rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/30 flex items-center justify-center mx-auto">
                    <AlertTriangle className="w-5 h-5 text-[#d4af37]" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#f4f4f5]">
                      Sign in required
                    </h3>
                    <p className="text-sm text-[#a1a1aa] mt-1">
                      Sign in with Google so our reviewers can verify and prevent spam reports.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => signInWithGoogle()}
                    className="px-5 py-2.5 rounded-lg ward-gold-btn text-sm font-semibold hover:brightness-110 transition cursor-pointer"
                  >
                    Continue with Google
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="report-reason"
                      className="block text-xs font-medium text-[#a1a1aa] uppercase tracking-wider mb-1.5"
                    >
                      Issue category
                    </label>
                    <select
                      id="report-reason"
                      value={reason}
                      onChange={(e) => setReason(e.target.value as ReportReason)}
                      className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3.5 py-2.5 text-sm text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
                    >
                      {REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="report-details"
                      className="block text-xs font-medium text-[#a1a1aa] uppercase tracking-wider mb-1.5"
                    >
                      Details
                    </label>
                    <textarea
                      id="report-details"
                      rows={4}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Describe the suspicious URL, outdated date, or incorrect task requirement..."
                      className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3.5 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#d4af37] focus:outline-none resize-none"
                    />
                  </div>

                  {error && (
                    <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3 py-2">
                      {error}
                    </p>
                  )}

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleClose}
                      className="px-4 py-2 rounded-lg border border-white/[0.08] text-sm text-[#a1a1aa] hover:text-[#f4f4f5] transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 rounded-lg bg-[#d4af37] hover:bg-[#e6c968] disabled:opacity-60 text-[#09090b] text-sm font-medium transition-colors cursor-pointer"
                    >
                      {submitting ? 'Submitting...' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
