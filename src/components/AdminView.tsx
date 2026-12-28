import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Download,
  LayoutDashboard,
  Lock,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from './FirebaseProvider';
import { ADMIN_EMAIL } from '../firebase';
import {
  deleteCalendarEventFromDb,
  deleteCampaignFromDb,
  deleteNewsletterSubscriberFromDb,
  deleteUserProfileFromDb,
  fetchAllReportsForAdmin,
  fetchNewsletterListForAdmin,
  fetchUsersListForAdmin,
  saveCalendarEventToDb,
  saveCampaignToDb,
  seedInitialCatalogToDb,
  updateReportStatusInDb,
} from '../services/wardDb';
import { AIRDROP_CAMPAIGNS, INITIAL_CALENDAR_EVENTS } from '../data/campaigns';
import { ASSET_PATHS, SUPPORTED_CHAINS } from '../config/contracts';
import { getCampaignStatusLabel, shortenAddress } from '../utils/wardLogic';
import type {
  AdminUserRecord,
  AirdropCampaign,
  CalendarEvent,
  CalendarEventType,
  CampaignCategory,
  CampaignReport,
  CampaignStatus,
  ChainId,
  MembershipTierId,
  ReportStatus,
  RewardType,
} from '../types';

interface AdminViewProps {
  campaigns: AirdropCampaign[];
  calendarEvents: CalendarEvent[];
  onRefreshCatalog: () => Promise<void>;
}

type AdminTab = 'overview' | 'members' | 'campaigns' | 'calendar' | 'reports' | 'newsletter';

const CATEGORIES: CampaignCategory[] = [
  'DeFi',
  'Gaming',
  'Infrastructure',
  'Layer 2',
  'Testnet',
  'NFT',
  'Security',
  'Social',
];
const STATUSES: CampaignStatus[] = ['claim_live', 'ongoing', 'upcoming', 'potential', 'ended'];
const REWARD_TYPES: RewardType[] = ['Token', 'Points', 'NFT', 'Stablecoin'];
const EVENT_TYPES: CalendarEventType[] = ['claim_live', 'snapshot', 'deadline', 'announcement'];
const SECURITY_GRADES: Array<AirdropCampaign['securityGrade']> = ['Verified', 'Reviewed', 'Monitor'];

const ART_PRESETS: Array<{ label: string; url: string }> = [
  { label: 'DeFi Bullion', url: ASSET_PATHS.catDefiBullion },
  { label: 'Layer 2 Monolith', url: ASSET_PATHS.catL2Monolith },
  { label: 'Gaming Artifact', url: ASSET_PATHS.catGamingArtifact },
  { label: 'Infra Lattice', url: ASSET_PATHS.catInfraLattice },
  { label: 'NFT Plinth', url: ASSET_PATHS.catNftPlinth },
  { label: 'Security Vault', url: ASSET_PATHS.heroVault },
  { label: 'Protocol Orbit', url: ASSET_PATHS.protocolOrbit },
  { label: 'Liquidity Monolith', url: ASSET_PATHS.liquidityMonolith },
  { label: 'ZK Lattice', url: ASSET_PATHS.zkLattice },
];

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: string[][]): void {
  const content = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function makeEmptyCampaign(): AirdropCampaign {
  return {
    id: '',
    name: '',
    ticker: '',
    category: 'DeFi',
    chainId: 'base',
    status: 'ongoing',
    rewardType: 'Points',
    verified: true,
    featured: false,
    addedDaysAgo: 0,
    shortDescription: '',
    overview: '',
    rewardSummary: '',
    deadlineLabel: 'TBD',
    officialUrl: 'https://',
    socialLabel: '',
    verificationNote: 'Reviewed by WARD moderation team.',
    securityGrade: 'Reviewed',
    imageUrl: ASSET_PATHS.catDefiBullion,
    participantsLabel: 'Tracking live',
    eligibility: '',
    tasks: [
      {
        id: 't1',
        title: 'Verify official campaign link',
        detail: 'Always confirm domains and contract addresses before signing.',
        estimatedMinutes: 2,
      },
    ],
  };
}

function makeEmptyCalendarEvent(): CalendarEvent {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: '',
    campaignId: '',
    title: '',
    projectName: '',
    dateIso: today,
    type: 'announcement',
    chainId: 'base',
    summary: '',
  };
}

function tierLabel(tier: MembershipTierId | null): string {
  if (tier === 'desk') return 'Desk';
  if (tier === 'founding') return 'Founding';
  if (tier === 'pro') return 'Pro';
  return 'Free';
}

export function AdminView({ campaigns, calendarEvents, onRefreshCatalog }: AdminViewProps) {
  const { user, isAdmin, signInWithGoogle } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [members, setMembers] = useState<AdminUserRecord[]>([]);
  const [reports, setReports] = useState<CampaignReport[]>([]);
  const [subscribers, setSubscribers] = useState<
    Array<{ id: string; email: string; subscribedAtLabel: string }>
  >([]);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Filters & search
  const [campaignSearch, setCampaignSearch] = useState('');
  const [campaignStatusFilter, setCampaignStatusFilter] = useState<'all' | CampaignStatus>('all');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberTierFilter, setMemberTierFilter] = useState<'all' | 'paid' | 'free'>('all');
  const [reportFilter, setReportFilter] = useState<'all' | ReportStatus>('all');
  const [subscriberSearch, setSubscriberSearch] = useState('');
  const [calendarSearch, setCalendarSearch] = useState('');

  // Editors & inline confirmations
  const [editingCampaign, setEditingCampaign] = useState<AirdropCampaign | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [reportNotes, setReportNotes] = useState<Record<string, string>>({});
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadAdminData = async () => {
    if (!isAdmin) return;
    setLoadingMeta(true);
    try {
      const [memberList, rptList, subList] = await Promise.all([
        fetchUsersListForAdmin(),
        fetchAllReportsForAdmin(),
        fetchNewsletterListForAdmin(),
      ]);
      setMembers(memberList);
      setReports(rptList);
      setSubscribers(subList);
    } catch (err) {
      console.error('Admin load error:', err);
      setStatusMessage('Could not load some admin records. Check console for details.');
    } finally {
      setLoadingMeta(false);
    }
  };

  useEffect(() => {
    loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  const handleCopyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedId(key);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const filteredCampaigns = useMemo(() => {
    const q = campaignSearch.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (campaignStatusFilter !== 'all' && c.status !== campaignStatusFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.ticker.toLowerCase().includes(q) ||
        SUPPORTED_CHAINS[c.chainId].name.toLowerCase().includes(q)
      );
    });
  }, [campaigns, campaignSearch, campaignStatusFilter]);

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return members.filter((m) => {
      if (memberTierFilter === 'paid' && !m.activeTierId) return false;
      if (memberTierFilter === 'free' && m.activeTierId) return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.linkedWallet.toLowerCase().includes(q) ||
        m.preferredChain.toLowerCase().includes(q)
      );
    });
  }, [members, memberSearch, memberTierFilter]);

  const filteredReports = useMemo(() => {
    if (reportFilter === 'all') return reports;
    return reports.filter((r) => r.status === reportFilter);
  }, [reports, reportFilter]);

  const filteredSubscribers = useMemo(() => {
    const q = subscriberSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) => s.email.toLowerCase().includes(q));
  }, [subscribers, subscriberSearch]);

  const filteredEvents = useMemo(() => {
    const q = calendarSearch.trim().toLowerCase();
    return [...calendarEvents]
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso))
      .filter((ev) => {
        if (!q) return true;
        return (
          ev.title.toLowerCase().includes(q) ||
          ev.projectName.toLowerCase().includes(q) ||
          ev.type.toLowerCase().includes(q)
        );
      });
  }, [calendarEvents, calendarSearch]);

  const networkBreakdown = useMemo(() => {
    const counts: Record<ChainId, number> = { base: 0, ethereum: 0, arbitrum: 0 };
    campaigns.forEach((c) => {
      counts[c.chainId] = (counts[c.chainId] || 0) + 1;
    });
    const total = Math.max(campaigns.length, 1);
    return (['base', 'ethereum', 'arbitrum'] as const).map((cid) => ({
      chainId: cid,
      name: SUPPORTED_CHAINS[cid].name,
      count: counts[cid],
      pct: Math.round((counts[cid] / total) * 100),
    }));
  }, [campaigns]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="rounded-2xl border border-[#d4af37]/25 bg-[#111114] p-8 shadow-[0_28px_72px_-32px_rgba(0,0,0,0.9)]">
          <div className="w-12 h-12 rounded-xl bg-[#d4af37]/15 border border-[#d4af37]/35 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-5 h-5 text-[#e6c968]" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#f4f4f5]">Admin Board Access</h1>
          <p className="text-sm text-[#a1a1aa] mt-2 mb-6">
            Sign in with the authorized WARD administrator Google account to manage listings, calendar events, community reports, member signups, and newsletter subscribers.
          </p>
          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="px-6 py-2.5 rounded-lg ward-gold-btn text-sm font-semibold hover:brightness-110 transition cursor-pointer"
          >
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-xl mx-auto px-4 py-24 text-center">
        <div className="rounded-2xl border border-rose-500/30 bg-[#111114] p-8">
          <ShieldAlert className="w-8 h-8 text-rose-400 mx-auto mb-3" />
          <h1 className="font-display text-xl font-bold text-[#f4f4f5]">Restricted Area</h1>
          <p className="text-sm text-[#a1a1aa] mt-2">
            Signed in as <span className="text-[#f4f4f5]">{user.email}</span>. Only verified admin{' '}
            <span className="font-mono-tabular text-[#e6c968]">{ADMIN_EMAIL}</span> can access this board.
          </p>
        </div>
      </div>
    );
  }

  const handleSeed = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      await seedInitialCatalogToDb(AIRDROP_CAMPAIGNS, INITIAL_CALENDAR_EVENTS);
      await onRefreshCatalog();
      setStatusMessage('Curated campaigns and calendar events synced to Firestore.');
    } catch {
      setStatusMessage('Could not sync Firestore catalog. Check console for details.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCampaign || !editingCampaign.name.trim()) return;
    setSaving(true);
    try {
      const slug =
        editingCampaign.id.trim() ||
        editingCampaign.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '');
      await saveCampaignToDb({ ...editingCampaign, id: slug });
      await onRefreshCatalog();
      setEditingCampaign(null);
      setStatusMessage(`Saved campaign "${editingCampaign.name}" to Firestore.`);
    } catch {
      setStatusMessage('Failed to save campaign. Verify fields and try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCampaign = async (campaign: AirdropCampaign) => {
    setSaving(true);
    try {
      await deleteCampaignFromDb(campaign.id);
      await onRefreshCatalog();
      setConfirmDeleteKey(null);
      setStatusMessage(`Deleted campaign "${campaign.name}".`);
    } catch {
      setStatusMessage('Could not delete campaign.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCalendarEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEvent || !editingEvent.title.trim()) return;
    setSaving(true);
    try {
      const slug =
        editingEvent.id.trim() ||
        `evt-${editingEvent.projectName || editingEvent.title}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
          .slice(0, 60);
      await saveCalendarEventToDb({ ...editingEvent, id: slug });
      await onRefreshCatalog();
      setEditingEvent(null);
      setStatusMessage(`Saved calendar event "${editingEvent.title}".`);
    } catch {
      setStatusMessage('Could not save calendar event.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCalendarEvent = async (ev: CalendarEvent) => {
    setSaving(true);
    try {
      await deleteCalendarEventFromDb(ev.id);
      await onRefreshCatalog();
      setConfirmDeleteKey(null);
      setStatusMessage(`Removed calendar event "${ev.title}".`);
    } catch {
      setStatusMessage('Could not delete calendar event.');
    } finally {
      setSaving(false);
    }
  };

  const handleReportUpdate = async (reportId: string, status: ReportStatus) => {
    const customNote = reportNotes[reportId]?.trim();
    const note = customNote || `Marked ${status} by ${user.email}`;
    try {
      await updateReportStatusInDb(reportId, status, note);
      await loadAdminData();
      setStatusMessage(`Report updated to ${status}.`);
    } catch {
      setStatusMessage('Could not update report status.');
    }
  };

  const handleDeleteMember = async (member: AdminUserRecord) => {
    setSaving(true);
    try {
      await deleteUserProfileFromDb(member.uid);
      await loadAdminData();
      setConfirmDeleteKey(null);
      setStatusMessage(`Removed member profile for ${member.email || member.displayName}.`);
    } catch {
      setStatusMessage('Could not remove member profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSubscriber = async (sub: { id: string; email: string }) => {
    setSaving(true);
    try {
      await deleteNewsletterSubscriberFromDb(sub.id);
      await loadAdminData();
      setConfirmDeleteKey(null);
      setStatusMessage(`Removed subscriber ${sub.email}.`);
    } catch {
      setStatusMessage('Could not remove subscriber.');
    } finally {
      setSaving(false);
    }
  };

  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const activeCampaignsCount = campaigns.filter(
    (c) => c.status === 'claim_live' || c.status === 'ongoing'
  ).length;
  const paidMembersCount = members.filter((m) => m.activeTierId !== null).length;

  const tabs: Array<{ id: AdminTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
    { id: 'members', label: `Members (${members.length})`, Icon: Users },
    { id: 'campaigns', label: `Campaigns (${campaigns.length})`, Icon: Database },
    { id: 'calendar', label: `Calendar (${calendarEvents.length})`, Icon: Calendar },
    { id: 'reports', label: `Reports (${openReportsCount})`, Icon: ShieldAlert },
    { id: 'newsletter', label: `Subscribers (${subscribers.length})`, Icon: Mail },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20">
      {/* Executive Obsidian Header Banner */}
      <div className="relative rounded-2xl border border-[#d4af37]/30 bg-[#0b0b0e] p-6 sm:p-8 overflow-hidden shadow-[0_28px_72px_-32px_rgba(0,0,0,0.92)]">
        <img
          src={ASSET_PATHS.dashboardTerminalBg}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#09090b]/92 via-[#09090b]/78 to-[#09090b]/85"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#f3dc92]/75 to-transparent"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-[0.24em] text-[#e6c968] mb-2">
              Admin Board · {user.email}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold ward-gradient-text">
              WARD Control Panel
            </h1>
            <p className="text-sm text-[#a1a1aa] mt-1.5 max-w-xl">
              Manage member signups, airdrop listings, calendar milestones, moderation reports, and newsletter dispatches.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSeed}
              disabled={saving}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#d4af37]/40 bg-[#d4af37]/10 hover:bg-[#d4af37]/20 text-xs font-medium text-[#e6c968] transition cursor-pointer disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" />
              Sync Catalog
            </button>
            <button
              type="button"
              onClick={() => {
                onRefreshCatalog();
                loadAdminData();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-white/[0.1] bg-[#111114]/90 hover:border-white/[0.2] text-xs font-medium text-[#f4f4f5] transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingMeta ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('campaigns');
                setEditingCampaign(makeEmptyCampaign());
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg ward-gold-btn text-xs font-semibold hover:brightness-110 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Campaign
            </button>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#d4af37]/35 bg-[#d4af37]/10 px-4 py-2.5 text-xs text-[#f4f4f5]">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[#a1a1aa] hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 mt-6 mb-8 pb-2 border-b border-white/[0.06]">
        {tabs.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setConfirmDeleteKey(null);
              }}
              className={`relative inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                active
                  ? 'text-[#f3dc92]'
                  : 'text-[#a1a1aa] hover:text-[#f4f4f5]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="ward-admin-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-lg border border-[#d4af37]/50 bg-[#d4af37]/14"
                />
              )}
              <Icon className="relative z-10 w-3.5 h-3.5" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. Overview Tab */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Registered Signups',
                value: members.length,
                sub: `${paidMembersCount} with membership pass`,
              },
              {
                label: 'Active Campaigns',
                value: activeCampaignsCount,
                sub: `${campaigns.length} total listings`,
              },
              {
                label: 'Open Reports',
                value: openReportsCount,
                sub: `${reports.length} submitted total`,
              },
              {
                label: 'Newsletter Audience',
                value: subscribers.length,
                sub: 'Firestore stored emails',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-white/[0.08] bg-[#111114] p-5"
              >
                <p className="text-[11px] font-mono-tabular text-[#a1a1aa] uppercase tracking-[0.14em]">
                  {stat.label}
                </p>
                <p className="font-display text-3xl font-bold text-[#f4f4f5] tabular-nums mt-2">
                  {stat.value}
                </p>
                <p className="text-xs text-[#71717a] mt-1">{stat.sub}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Network Coverage */}
            <div className="lg:col-span-5 rounded-xl border border-white/[0.08] bg-[#111114] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-semibold text-[#f4f4f5]">
                  Listings by Network
                </h2>
                <span className="text-xs font-mono-tabular text-[#a1a1aa]">
                  {campaigns.length} total
                </span>
              </div>
              <div className="space-y-4">
                {networkBreakdown.map((item) => (
                  <div key={item.chainId}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#f4f4f5] font-medium">{item.name}</span>
                      <span className="font-mono-tabular text-[#e6c968]">
                        {item.count} ({item.pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8f6c1b] via-[#d4af37] to-[#f3dc92]"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Signups Preview */}
            <div className="lg:col-span-7 rounded-xl border border-white/[0.08] bg-[#111114] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-semibold text-[#f4f4f5]">
                  Recent Member Signups
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('members')}
                  className="text-xs text-[#e6c968] hover:text-[#f3dc92] cursor-pointer"
                >
                  View all
                </button>
              </div>
              {members.length === 0 ? (
                <p className="text-sm text-[#71717a] py-6">
                  No member profiles recorded in Firestore yet.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {members.slice(0, 5).map((m) => (
                    <div key={m.uid} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#f4f4f5] truncate">
                          {m.displayName}
                        </p>
                        <p className="text-xs text-[#a1a1aa] truncate">{m.email || m.uid}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-xs">
                        <span className="px-2 py-0.5 rounded-md border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#e6c968]">
                          {tierLabel(m.activeTierId)}
                        </span>
                        <span className="text-[#71717a] hidden sm:inline">
                          {m.updatedAtLabel}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Open Moderation Queue Snapshot */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#f4f4f5]">
                Moderation Snapshot
              </h2>
              <button
                type="button"
                onClick={() => setTab('reports')}
                className="text-xs text-[#e6c968] hover:text-[#f3dc92] cursor-pointer"
              >
                Open queue
              </button>
            </div>
            {openReportsCount === 0 ? (
              <div className="flex items-center gap-2.5 text-sm text-emerald-300">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                No open campaign reports requiring attention.
              </div>
            ) : (
              <div className="space-y-2.5">
                {reports
                  .filter((r) => r.status === 'open')
                  .slice(0, 3)
                  .map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#f4f4f5] truncate">
                          {r.campaignName} ·{' '}
                          <span className="text-amber-300 font-normal">{r.reason}</span>
                        </p>
                        <p className="text-xs text-[#a1a1aa] truncate mt-0.5">{r.details}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('reports')}
                        className="text-xs text-[#e6c968] hover:text-white shrink-0 cursor-pointer"
                      >
                        Review
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. Members / Signups Tab (Standard Read-Only Profile Directory) */}
      {tab === 'members' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-1 flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#71717a] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search name, email, network, or wallet..."
                  className="w-full rounded-lg border border-white/[0.08] bg-[#111114] pl-9 pr-4 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <select
                value={memberTierFilter}
                onChange={(e) => setMemberTierFilter(e.target.value as 'all' | 'paid' | 'free')}
                aria-label="Filter members by tier"
                className="rounded-lg border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-sm text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
              >
                <option value="all">All Tiers</option>
                <option value="paid">Pass Holders</option>
                <option value="free">Free Members</option>
              </select>
            </div>
            <button
              type="button"
              disabled={filteredMembers.length === 0}
              onClick={() =>
                downloadCsv(
                  'ward-members.csv',
                  ['Name', 'Email', 'Tier', 'Preferred Network', 'Linked Wallet', 'Season Joined', 'Updated'],
                  filteredMembers.map((m) => [
                    m.displayName,
                    m.email,
                    tierLabel(m.activeTierId),
                    SUPPORTED_CHAINS[m.preferredChain].name,
                    m.linkedWallet,
                    m.hasJoinedSeason ? 'Yes' : 'No',
                    m.updatedAtLabel,
                  ])
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.1] bg-[#111114] hover:border-[#d4af37]/50 text-xs font-medium text-[#f4f4f5] transition disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111114] overflow-x-auto">
            {filteredMembers.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#a1a1aa]">
                No matching member signups found in Firestore.
              </div>
            ) : (
              <table className="w-full text-left text-sm min-w-[760px]">
                <thead className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-[#a1a1aa]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Member</th>
                    <th className="px-4 py-3 font-medium">Public Wallet</th>
                    <th className="px-4 py-3 font-medium">Network</th>
                    <th className="px-4 py-3 font-medium">Tier</th>
                    <th className="px-4 py-3 font-medium">Season 01</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                    <th className="px-4 py-3 font-medium text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredMembers.map((m) => (
                    <tr key={m.uid} className="hover:bg-[#17171c]/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#f4f4f5]">{m.displayName}</div>
                        <div className="text-xs text-[#a1a1aa]">{m.email || m.uid}</div>
                      </td>
                      <td className="px-4 py-3 text-xs font-mono-tabular text-[#d4d4d8]">
                        {m.linkedWallet ? (
                          <button
                            type="button"
                            onClick={() => handleCopyText(m.uid, m.linkedWallet)}
                            className="inline-flex items-center gap-1.5 hover:text-[#f3dc92] cursor-pointer"
                            title="Copy public address"
                          >
                            {shortenAddress(m.linkedWallet)}
                            {copiedId === m.uid ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3 text-[#71717a]" />
                            )}
                          </button>
                        ) : (
                          <span className="text-[#71717a]">Not linked</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#a1a1aa]">
                        {SUPPORTED_CHAINS[m.preferredChain].name}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span
                          className={`px-2 py-0.5 rounded-md border ${
                            m.activeTierId
                              ? 'border-[#d4af37]/35 bg-[#d4af37]/12 text-[#e6c968]'
                              : 'border-white/[0.08] bg-white/[0.03] text-[#a1a1aa]'
                          }`}
                        >
                          {tierLabel(m.activeTierId)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {m.hasJoinedSeason ? (
                          <span className="text-emerald-400">Joined</span>
                        ) : (
                          <span className="text-[#71717a]">Pending</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#a1a1aa]">{m.updatedAtLabel}</td>
                      <td className="px-4 py-3 text-right">
                        {confirmDeleteKey === `mem:${m.uid}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteMember(m)}
                              className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-[11px] text-rose-300 cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2 py-1 text-[11px] text-[#a1a1aa] hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`mem:${m.uid}`)}
                            className="p-1.5 rounded-md border border-white/[0.08] text-[#a1a1aa] hover:text-rose-400 hover:border-rose-500/40 cursor-pointer"
                            aria-label={`Remove profile for ${m.email || m.displayName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <p className="text-xs text-[#71717a]">
            Account records show basic profile details and optional public addresses only. Member wallets remain strictly self-custodial.
          </p>
        </div>
      )}

      {/* 3. Campaigns Tab */}
      {tab === 'campaigns' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-1 flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#71717a] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={campaignSearch}
                  onChange={(e) => setCampaignSearch(e.target.value)}
                  placeholder="Filter by name, ticker, category, or network..."
                  className="w-full rounded-lg border border-white/[0.08] bg-[#111114] pl-9 pr-4 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <select
                value={campaignStatusFilter}
                onChange={(e) => setCampaignStatusFilter(e.target.value as 'all' | CampaignStatus)}
                aria-label="Filter campaigns by status"
                className="rounded-lg border border-white/[0.08] bg-[#111114] px-3 py-2.5 text-sm text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {getCampaignStatusLabel(st)}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setEditingCampaign(makeEmptyCampaign())}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg ward-gold-btn text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Campaign
            </button>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111114] overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[700px]">
              <thead className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-[#a1a1aa]">
                <tr>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Network</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Deadline</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredCampaigns.map((c) => (
                  <tr key={c.id} className="hover:bg-[#17171c]/60 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#f4f4f5] flex items-center gap-2">
                        {c.name}
                        {c.featured && (
                          <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-[#d4af37]/15 text-[#e6c968]">
                            Featured
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono-tabular text-[#a1a1aa]">{c.ticker}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#a1a1aa]">{c.category}</td>
                    <td className="px-4 py-3 text-xs text-[#a1a1aa]">
                      {SUPPORTED_CHAINS[c.chainId].name}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className="px-2 py-0.5 rounded-md border border-[#d4af37]/30 bg-[#d4af37]/10 text-[#e6c968]">
                        {getCampaignStatusLabel(c.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#a1a1aa]">{c.deadlineLabel}</td>
                    <td className="px-4 py-3 text-right">
                      {confirmDeleteKey === `cmp:${c.id}` ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteCampaign(c)}
                            className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-[11px] text-rose-300 cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="px-2 py-1 text-[11px] text-[#a1a1aa] hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingCampaign({ ...c })}
                            className="p-1.5 rounded-md border border-white/[0.08] text-[#a1a1aa] hover:text-[#f4f4f5] hover:border-[#d4af37]/50 cursor-pointer"
                            aria-label={`Edit ${c.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`cmp:${c.id}`)}
                            className="p-1.5 rounded-md border border-white/[0.08] text-[#a1a1aa] hover:text-rose-400 hover:border-rose-500/40 cursor-pointer"
                            aria-label={`Delete ${c.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Calendar Events Tab */}
      {tab === 'calendar' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#71717a] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={calendarSearch}
                onChange={(e) => setCalendarSearch(e.target.value)}
                placeholder="Search milestone, project, or type..."
                className="w-full rounded-lg border border-white/[0.08] bg-[#111114] pl-9 pr-4 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setEditingEvent(makeEmptyCalendarEvent())}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg ward-gold-btn text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Event
            </button>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111114] overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[680px]">
              <thead className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-[#a1a1aa]">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Title</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Network</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {filteredEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#17171c]/60 transition-colors">
                    <td className="px-4 py-3 text-xs font-mono-tabular text-[#e6c968]">
                      {ev.dateIso}
                    </td>
                    <td className="px-4 py-3 text-[#f4f4f5] font-medium">{ev.title}</td>
                    <td className="px-4 py-3 text-xs text-[#a1a1aa]">{ev.projectName}</td>
                    <td className="px-4 py-3 text-xs capitalize text-[#d4d4d8]">
                      {ev.type.replace('_', ' ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#a1a1aa]">
                      {SUPPORTED_CHAINS[ev.chainId].name}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {confirmDeleteKey === `evt:${ev.id}` ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDeleteCalendarEvent(ev)}
                            className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-[11px] text-rose-300 cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="px-2 py-1 text-[11px] text-[#a1a1aa] hover:text-white cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingEvent({ ...ev })}
                            className="p-1.5 rounded-md border border-white/[0.08] text-[#a1a1aa] hover:text-[#f4f4f5] hover:border-[#d4af37]/50 cursor-pointer"
                            aria-label={`Edit ${ev.title}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`evt:${ev.id}`)}
                            className="p-1.5 rounded-md border border-white/[0.08] text-[#a1a1aa] hover:text-rose-400 hover:border-rose-500/40 cursor-pointer"
                            aria-label={`Delete ${ev.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 5. Reports Tab */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(['all', 'open', 'resolved', 'dismissed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setReportFilter(status)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium capitalize border transition cursor-pointer ${
                  reportFilter === status
                    ? 'border-[#d4af37]/50 bg-[#d4af37]/15 text-[#f3dc92]'
                    : 'border-white/[0.08] bg-[#111114] text-[#a1a1aa] hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filteredReports.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#111114] p-10 text-center">
              <CheckCircle2 className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm text-[#f4f4f5] font-medium">Moderation queue is clear</p>
              <p className="text-xs text-[#a1a1aa] mt-1">
                Submitted campaign reports matching this filter will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rpt) => (
                <div
                  key={rpt.id}
                  className="rounded-xl border border-white/[0.08] bg-[#111114] p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#f4f4f5]">{rpt.campaignName}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md border border-amber-500/30 bg-amber-500/10 text-amber-300">
                          {rpt.reason}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-[#a1a1aa] uppercase">
                          {rpt.status}
                        </span>
                      </div>
                      <p className="text-sm text-[#d4d4d8]">{rpt.details}</p>
                      <p className="text-xs text-[#71717a]">
                        Reported by {rpt.reporterEmail || rpt.reporterUid} · {rpt.createdAtLabel}
                      </p>
                      {rpt.adminNote && (
                        <p className="text-xs text-[#e6c968]/85 pt-0.5">Note: {rpt.adminNote}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleReportUpdate(rpt.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                      >
                        Resolve
                      </button>
                      {rpt.status !== 'open' && (
                        <button
                          type="button"
                          onClick={() => handleReportUpdate(rpt.id, 'open')}
                          className="px-3 py-1.5 rounded-lg border border-[#d4af37]/35 bg-[#d4af37]/10 text-xs text-[#e6c968] hover:bg-[#d4af37]/20 cursor-pointer"
                        >
                          Reopen
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleReportUpdate(rpt.id, 'dismissed')}
                        className="px-3 py-1.5 rounded-lg border border-white/[0.08] text-xs text-[#a1a1aa] hover:text-[#f4f4f5] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={reportNotes[rpt.id] ?? ''}
                    onChange={(e) =>
                      setReportNotes((prev) => ({ ...prev, [rpt.id]: e.target.value }))
                    }
                    placeholder="Optional admin resolution note..."
                    className="w-full rounded-lg border border-white/[0.06] bg-[#09090b] px-3 py-2 text-xs text-[#f4f4f5] placeholder:text-[#52525b] focus:border-[#d4af37]/60 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 6. Subscribers Tab */}
      {tab === 'newsletter' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#71717a] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={subscriberSearch}
                onChange={(e) => setSubscriberSearch(e.target.value)}
                placeholder="Search subscriber email..."
                className="w-full rounded-lg border border-white/[0.08] bg-[#111114] pl-9 pr-4 py-2.5 text-sm text-[#f4f4f5] placeholder:text-[#71717a] focus:border-[#d4af37] focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={filteredSubscribers.length === 0}
              onClick={() =>
                downloadCsv(
                  'ward-subscribers.csv',
                  ['Email', 'Subscribed'],
                  filteredSubscribers.map((s) => [s.email, s.subscribedAtLabel])
                )
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/[0.1] bg-[#111114] hover:border-[#d4af37]/50 text-xs font-medium text-[#f4f4f5] transition disabled:opacity-40 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#111114] overflow-x-auto">
            {filteredSubscribers.length === 0 ? (
              <div className="p-10 text-center text-sm text-[#a1a1aa]">
                No newsletter subscribers found.
              </div>
            ) : (
              <table className="w-full text-left text-sm min-w-[480px]">
                <thead className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-[#a1a1aa]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Subscribed</th>
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredSubscribers.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#17171c]/60">
                      <td className="px-4 py-3 text-[#f4f4f5]">{sub.email}</td>
                      <td className="px-4 py-3 text-xs text-[#a1a1aa]">
                        {sub.subscribedAtLabel}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {confirmDeleteKey === `sub:${sub.id}` ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeleteSubscriber(sub)}
                              className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-[11px] text-rose-300 cursor-pointer"
                            >
                              Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(null)}
                              className="px-2 py-1 text-[11px] text-[#a1a1aa] hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(`sub:${sub.id}`)}
                            className="p-1.5 rounded-md border border-white/[0.08] text-[#a1a1aa] hover:text-rose-400 hover:border-rose-500/40 cursor-pointer"
                            aria-label={`Remove ${sub.email}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Campaign Add/Edit Modal */}
      {editingCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/85 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveCampaign}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-[#d4af37]/30 bg-[#111114] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                {editingCampaign.id ? `Edit ${editingCampaign.name}` : 'New Campaign Listing'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                className="text-[#a1a1aa] hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Project Name</label>
                <input
                  required
                  value={editingCampaign.name}
                  onChange={(e) =>
                    setEditingCampaign({ ...editingCampaign, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Ticker</label>
                <input
                  required
                  value={editingCampaign.ticker}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      ticker: e.target.value.toUpperCase(),
                    })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5] focus:border-[#d4af37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Category</label>
                <select
                  value={editingCampaign.category}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      category: e.target.value as CampaignCategory,
                    })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Network</label>
                <select
                  value={editingCampaign.chainId}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      chainId: e.target.value as ChainId,
                    })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                >
                  {(['base', 'ethereum', 'arbitrum'] as const).map((cid) => (
                    <option key={cid} value={cid}>
                      {SUPPORTED_CHAINS[cid].name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Status</label>
                <select
                  value={editingCampaign.status}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      status: e.target.value as CampaignStatus,
                    })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {getCampaignStatusLabel(st)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Reward Type</label>
                <select
                  value={editingCampaign.rewardType}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      rewardType: e.target.value as RewardType,
                    })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                >
                  {REWARD_TYPES.map((rt) => (
                    <option key={rt} value={rt}>
                      {rt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Reward Summary</label>
                <input
                  required
                  value={editingCampaign.rewardSummary}
                  onChange={(e) =>
                    setEditingCampaign({ ...editingCampaign, rewardSummary: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Deadline Label</label>
                <input
                  required
                  value={editingCampaign.deadlineLabel}
                  onChange={(e) =>
                    setEditingCampaign({ ...editingCampaign, deadlineLabel: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Security Grade</label>
                <select
                  value={editingCampaign.securityGrade}
                  onChange={(e) =>
                    setEditingCampaign({
                      ...editingCampaign,
                      securityGrade: e.target.value as AirdropCampaign['securityGrade'],
                    })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                >
                  {SECURITY_GRADES.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Official URL</label>
                <input
                  required
                  value={editingCampaign.officialUrl}
                  onChange={(e) =>
                    setEditingCampaign({ ...editingCampaign, officialUrl: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                />
              </div>
            </div>

            {/* Obsidian & Gold Artwork Preset Picker */}
            <div>
              <label className="block text-xs text-[#a1a1aa] mb-2">Card Artwork Preset</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {ART_PRESETS.map((preset) => {
                  const selected = editingCampaign.imageUrl === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() =>
                        setEditingCampaign({ ...editingCampaign, imageUrl: preset.url })
                      }
                      className={`group relative rounded-lg overflow-hidden border transition cursor-pointer ${
                        selected
                          ? 'border-[#e6c968] ring-1 ring-[#d4af37]/50'
                          : 'border-white/[0.08] hover:border-white/[0.22]'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        className="w-full h-12 object-cover"
                      />
                      <span className="block text-[10px] py-1 px-1 bg-[#09090b]/90 text-[#d4d4d8] truncate">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">Short Description</label>
              <textarea
                required
                rows={2}
                value={editingCampaign.shortDescription}
                onChange={(e) =>
                  setEditingCampaign({ ...editingCampaign, shortDescription: e.target.value })
                }
                className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">Full Overview</label>
              <textarea
                required
                rows={3}
                value={editingCampaign.overview}
                onChange={(e) =>
                  setEditingCampaign({ ...editingCampaign, overview: e.target.value })
                }
                className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <label className="inline-flex items-center gap-2 text-xs text-[#f4f4f5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCampaign.verified}
                  onChange={(e) =>
                    setEditingCampaign({ ...editingCampaign, verified: e.target.checked })
                  }
                />
                Verified project
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-[#f4f4f5] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCampaign.featured}
                  onChange={(e) =>
                    setEditingCampaign({ ...editingCampaign, featured: e.target.checked })
                  }
                />
                Featured on homepage
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setEditingCampaign(null)}
                className="px-4 py-2 rounded-lg border border-white/[0.08] text-xs text-[#a1a1aa] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg ward-gold-btn text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Campaign'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Calendar Event Add/Edit Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]/85 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveCalendarEvent}
            className="w-full max-w-lg rounded-2xl border border-[#d4af37]/30 bg-[#111114] p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h2 className="font-display text-lg font-semibold text-[#f4f4f5]">
                {editingEvent.id ? 'Edit Calendar Event' : 'New Calendar Event'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="text-[#a1a1aa] hover:text-white cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#a1a1aa] mb-1">Event Title</label>
                <input
                  required
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Project Name</label>
                <input
                  required
                  value={editingEvent.projectName}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, projectName: e.target.value })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Date (YYYY-MM-DD)</label>
                <input
                  required
                  type="date"
                  value={editingEvent.dateIso.slice(0, 10)}
                  onChange={(e) => setEditingEvent({ ...editingEvent, dateIso: e.target.value })}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Event Type</label>
                <select
                  value={editingEvent.type}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, type: e.target.value as CalendarEventType })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                >
                  {EVENT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.replace('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#a1a1aa] mb-1">Network</label>
                <select
                  value={editingEvent.chainId}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, chainId: e.target.value as ChainId })
                  }
                  className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
                >
                  {(['base', 'ethereum', 'arbitrum'] as const).map((cid) => (
                    <option key={cid} value={cid}>
                      {SUPPORTED_CHAINS[cid].name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">Linked Campaign (Optional)</label>
              <select
                value={editingEvent.campaignId}
                onChange={(e) => setEditingEvent({ ...editingEvent, campaignId: e.target.value })}
                className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
              >
                <option value="">None</option>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">Summary</label>
              <textarea
                required
                rows={3}
                value={editingEvent.summary}
                onChange={(e) => setEditingEvent({ ...editingEvent, summary: e.target.value })}
                className="w-full rounded-lg border border-white/[0.08] bg-[#09090b] px-3 py-2 text-sm text-[#f4f4f5]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2 rounded-lg border border-white/[0.08] text-xs text-[#a1a1aa] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg ward-gold-btn text-xs font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Event'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
