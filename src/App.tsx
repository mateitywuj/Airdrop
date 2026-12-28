import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useAppKitAccount, useAppKitNetwork } from '@reown/appkit/react';
import {
  disconnectReownWallet,
  isReownConfigured,
  mapNumericChainIdToApp,
} from './config/appkit';
import { ASSET_PATHS } from './config/contracts';
import { AIRDROP_CAMPAIGNS, INITIAL_CALENDAR_EVENTS } from './data/campaigns';
import {
  MEMBERSHIP_TIERS,
  loadPersistedState,
  resetPersistedState,
  savePersistedState,
} from './data/seed';
import {
  fetchCalendarEventsFromDb,
  fetchCampaignsFromDb,
  fetchUserSyncState,
  saveCampaignProgressInDb,
  saveClaimReceiptInDb,
  subscribeNewsletterInDb,
  toggleSavedCampaignInDb,
} from './services/wardDb';
import type {
  AirdropCampaign,
  AppView,
  CalendarEvent,
  ChainId,
  MembershipTier,
  PaymentAsset,
  WalletSession,
  WardAppState,
} from './types';
import { applyApprovalRevoke, generateDeterministicTxHash } from './utils/wardLogic';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FirebaseProvider, useAuth } from './components/FirebaseProvider';
import { Navbar } from './components/Navbar';
import { VaultAtmosphere } from './components/VaultAtmosphere';
import { VaultIntroSplash } from './components/VaultIntroSplash';
import { OverviewView } from './components/OverviewView';
import { ExplorerView } from './components/ExplorerView';
import { CampaignDetailView } from './components/CampaignDetailView';
import { CalendarView } from './components/CalendarView';
import { DropsView } from './components/DropsView';
import { ShieldView } from './components/ShieldView';
import { DashboardView } from './components/DashboardView';
import { MembershipView } from './components/MembershipView';
import { ConsoleView } from './components/ConsoleView';
import { AdminView } from './components/AdminView';
import { WalletModal } from './components/WalletModal';
import { ContractDrawer } from './components/ContractDrawer';

function WardShell() {
  const { user, isAdmin } = useAuth();
  const [state, setState] = useState<WardAppState>(() => loadPersistedState());
  const [campaigns, setCampaigns] = useState<AirdropCampaign[]>(AIRDROP_CAMPAIGNS);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(INITIAL_CALENDAR_EVENTS);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(AIRDROP_CAMPAIGNS[0].id);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [contractTier, setContractTier] = useState<MembershipTier | null>(null);

  const reownAccount = useAppKitAccount();
  const reownNetwork = useAppKitNetwork();

  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeView, selectedCampaignId]);

  const refreshCatalogFromDb = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [dbCampaigns, dbEvents] = await Promise.all([
        fetchCampaignsFromDb(),
        fetchCalendarEventsFromDb(),
      ]);
      // Use Firestore catalog once populated; otherwise display curated starter set cleanly.
      if (dbCampaigns.length > 0) setCampaigns(dbCampaigns);
      if (dbEvents.length > 0) setCalendarEvents(dbEvents);
    } catch (err) {
      console.warn('Using curated local catalog:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalogFromDb();
  }, [refreshCatalogFromDb]);

  // Sync user watchlist & checklist progress when signed in via Google
  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchUserSyncState(user.uid)
      .then((synced) => {
        if (!active) return;
        setState((prev) => ({
          ...prev,
          savedCampaignIds: Array.from(new Set([...synced.savedIds, ...prev.savedCampaignIds])),
          participatingCampaignIds: Array.from(
            new Set([...synced.participatingIds, ...prev.participatingCampaignIds])
          ),
          completedTasks: {
            ...prev.completedTasks,
            ...synced.completedTasks,
          },
        }));
      })
      .catch((err) => {
        console.warn('User sync skipped:', err);
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Sync live Reown WalletConnect sessions
  useEffect(() => {
    if (!isReownConfigured()) return;
    if (reownAccount.isConnected && reownAccount.address) {
      const nextChain = mapNumericChainIdToApp(reownNetwork.chainId);
      setState((prev) => {
        if (
          prev.wallet?.mode === 'live' &&
          prev.wallet.source === 'reown' &&
          prev.wallet.address === reownAccount.address &&
          prev.wallet.chainId === nextChain
        ) {
          return prev;
        }
        const shouldIncrementCohort = !prev.hasJoinedSeason;
        return {
          ...prev,
          wallet: {
            address: reownAccount.address!,
            chainId: nextChain,
            mode: 'live',
            source: 'reown',
            connectedAt: prev.wallet?.connectedAt ?? new Date().toISOString(),
          },
          hasJoinedSeason: true,
          joinedParticipants: shouldIncrementCohort
            ? Math.min(prev.cohortCap, prev.joinedParticipants + 1)
            : prev.joinedParticipants,
        };
      });
    } else if (reownAccount.status === 'disconnected') {
      setState((prev) => {
        if (prev.wallet?.source !== 'reown') return prev;
        return {
          ...prev,
          wallet: null,
        };
      });
    }
  }, [reownAccount.isConnected, reownAccount.address, reownAccount.status, reownNetwork.chainId]);

  const unreadNotifications = state.notifications.filter((n) => !n.read).length;
  const activeCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) ?? campaigns[0] ?? AIRDROP_CAMPAIGNS[0];

  const handleOpenCampaign = (campaignId: string) => {
    setSelectedCampaignId(campaignId);
    setActiveView('campaign');
  };

  const handleToggleSaveCampaign = (campaignId: string) => {
    let nextSavedState = false;
    setState((prev) => {
      const exists = prev.savedCampaignIds.includes(campaignId);
      nextSavedState = !exists;
      return {
        ...prev,
        savedCampaignIds: exists
          ? prev.savedCampaignIds.filter((id) => id !== campaignId)
          : [...prev.savedCampaignIds, campaignId],
      };
    });
    if (user) {
      toggleSavedCampaignInDb(user.uid, campaignId, nextSavedState).catch((err) =>
        console.warn('Could not sync bookmark:', err)
      );
    }
  };

  const handleStartParticipating = (campaignId: string) => {
    let tasksForSync: string[] = [];
    setState((prev) => {
      tasksForSync = prev.completedTasks[campaignId] ?? [];
      if (prev.participatingCampaignIds.includes(campaignId)) return prev;
      return {
        ...prev,
        participatingCampaignIds: [...prev.participatingCampaignIds, campaignId],
      };
    });
    if (user) {
      saveCampaignProgressInDb(user.uid, campaignId, true, tasksForSync).catch((err) =>
        console.warn('Could not sync participation:', err)
      );
    }
  };

  const handleToggleCampaignTask = (campaignId: string, taskId: string) => {
    let updatedTasks: string[] = [];
    setState((prev) => {
      const current = prev.completedTasks[campaignId] ?? [];
      const exists = current.includes(taskId);
      updatedTasks = exists ? current.filter((id) => id !== taskId) : [...current, taskId];
      const shouldTrack = !exists && !prev.participatingCampaignIds.includes(campaignId);
      return {
        ...prev,
        participatingCampaignIds: shouldTrack
          ? [...prev.participatingCampaignIds, campaignId]
          : prev.participatingCampaignIds,
        completedTasks: {
          ...prev.completedTasks,
          [campaignId]: updatedTasks,
        },
      };
    });
    if (user) {
      saveCampaignProgressInDb(user.uid, campaignId, true, updatedTasks).catch((err) =>
        console.warn('Could not sync task progress:', err)
      );
    }
  };

  const handleMarkAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const handleSubscribeNewsletter = (email: string) => {
    setState((prev) => ({
      ...prev,
      newsletterEmail: email,
    }));
    subscribeNewsletterInDb(email).catch((err) =>
      console.warn('Could not persist newsletter subscriber:', err)
    );
  };

  const handleConnectWallet = (session: WalletSession) => {
    setState((prev) => {
      const shouldIncrementCohort = !prev.hasJoinedSeason;
      return {
        ...prev,
        wallet: session,
        hasJoinedSeason: true,
        joinedParticipants: shouldIncrementCohort
          ? Math.min(prev.cohortCap, prev.joinedParticipants + 1)
          : prev.joinedParticipants,
      };
    });
  };

  const handleDisconnectWallet = () => {
    if (state.wallet?.mode === 'live') {
      void disconnectReownWallet();
    }
    setState((prev) => ({
      ...prev,
      wallet: null,
    }));
  };

  const handleSwitchChain = (chainId: ChainId) => {
    setState((prev) =>
      prev.wallet
        ? {
            ...prev,
            wallet: { ...prev.wallet, chainId },
          }
        : prev
    );
  };

  const handleRunScan = () => {
    setState((prev) => ({
      ...prev,
      lastScanAt: new Date().toISOString(),
      scansCompleted: prev.scansCompleted + 1,
    }));
  };

  const handleRevokeApproval = (approvalId: string) => {
    setState((prev) => ({
      ...prev,
      approvals: applyApprovalRevoke(prev.approvals, approvalId),
    }));
  };

  const handleClaimMilestone = (milestoneId: string) => {
    setState((prev) => {
      const wallet = prev.wallet;
      if (!wallet) return prev;
      const target = prev.milestones.find((m) => m.id === milestoneId);
      if (!target || target.status === 'claimed') return prev;

      const bonusTokens =
        prev.activeTierId === 'desk'
          ? 12000
          : prev.activeTierId === 'founding'
          ? 3500
          : prev.activeTierId === 'pro'
          ? 1200
          : 0;
      const tokensClaimed =
        target.memberEstimateTokens + (milestoneId === 'drop-genesis' ? bonusTokens : 0);
      const nowIso = new Date().toISOString();
      const txHash = generateDeterministicTxHash(`${wallet.address}-${milestoneId}-${nowIso}`);
      const newReceipt = {
        id: `rcpt-${Date.now()}`,
        milestoneId,
        title: target.title,
        walletAddress: wallet.address,
        tokensClaimed,
        chainId: wallet.chainId,
        txHash,
        claimedAt: nowIso,
        platformFeeUsd: 0,
      };

      if (user) {
        saveClaimReceiptInDb(user.uid, newReceipt).catch((err) =>
          console.warn('Could not persist claim receipt:', err)
        );
      }

      return {
        ...prev,
        milestones: prev.milestones.map((m) =>
          m.id === milestoneId ? { ...m, status: 'claimed' } : m
        ),
        receipts: [newReceipt, ...prev.receipts],
        ledger: [
          {
            id: `led-claim-${Date.now()}`,
            kind: 'genesis_claim',
            label: `${target.title} (${tokensClaimed.toLocaleString('en-US')} WARD)`,
            walletAddress: wallet.address,
            chainId: wallet.chainId,
            amountUsd: 0,
            txHash,
            createdAt: nowIso,
          },
          ...prev.ledger,
        ],
      };
    });
  };

  const handleResetPreview = () => {
    if (state.wallet?.mode === 'live') {
      void disconnectReownWallet();
    }
    const fresh = resetPersistedState();
    setContractTier(null);
    setWalletModalOpen(false);
    setActiveView('overview');
    setState(fresh);
  };

  const handleConfirmPurchase = (
    tier: MembershipTier,
    asset: PaymentAsset,
    paymentAmountLabel: string
  ) => {
    setState((prev) => {
      const wallet = prev.wallet;
      if (!wallet) return prev;
      const nowIso = new Date().toISOString();
      const txHash = generateDeterministicTxHash(`${wallet.address}-${tier.id}-${asset}-${nowIso}`);
      return {
        ...prev,
        activeTierId: tier.id,
        ledger: [
          {
            id: `led-pass-${Date.now()}`,
            kind: 'membership',
            label: `${tier.name} Pass`,
            walletAddress: wallet.address,
            chainId: wallet.chainId,
            amountUsd: tier.priceUsd,
            paymentAsset: asset,
            paymentAmountLabel,
            tierId: tier.id,
            txHash,
            createdAt: nowIso,
          },
          ...prev.ledger,
        ],
      };
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen bg-[#09090b] text-[#f4f4f5] flex flex-col">
        <VaultIntroSplash />
        <VaultAtmosphere />

        <Navbar
          activeView={activeView}
          onNavigate={setActiveView}
          wallet={state.wallet}
          unreadCount={unreadNotifications}
          onOpenWallet={() => setWalletModalOpen(true)}
        />

        <main className="relative z-10 flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView === 'campaign' ? `campaign-${selectedCampaignId}` : activeView}
              initial={{ opacity: 0, y: 12, scale: 0.994 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.996 }}
              transition={{ duration: 0.28, ease: [0.19, 1, 0.22, 1] }}
            >
              {activeView === 'overview' && (
                <OverviewView
                  activeSeasonName={state.activeSeasonName}
                  seasonEndIso={state.seasonEndIso}
                  totalSeasonPoolTokens={state.totalSeasonPoolTokens}
                  joinedParticipants={state.joinedParticipants}
                  cohortCap={state.cohortCap}
                  wallet={state.wallet}
                  activeTierId={state.activeTierId}
                  milestones={state.milestones}
                  receipts={state.receipts}
                  foundingTier={MEMBERSHIP_TIERS[1]}
                  campaigns={campaigns}
                  savedCampaignIds={state.savedCampaignIds}
                  completedTasks={state.completedTasks}
                  newsletterEmail={state.newsletterEmail}
                  onNavigate={setActiveView}
                  onOpenDetail={handleOpenCampaign}
                  onToggleSave={handleToggleSaveCampaign}
                  onSubscribeNewsletter={handleSubscribeNewsletter}
                  onOpenWalletModal={() => setWalletModalOpen(true)}
                  onDisconnectWallet={handleDisconnectWallet}
                  onClaimMilestone={handleClaimMilestone}
                  onSelectTierForContract={(tier) => setContractTier(tier)}
                />
              )}

              {activeView === 'explore' && (
                <ExplorerView
                  campaigns={campaigns}
                  savedCampaignIds={state.savedCampaignIds}
                  onToggleSave={handleToggleSaveCampaign}
                  onOpenCampaign={handleOpenCampaign}
                  loading={catalogLoading}
                />
              )}

              {activeView === 'campaign' && (
                <CampaignDetailView
                  campaign={activeCampaign}
                  saved={state.savedCampaignIds.includes(activeCampaign.id)}
                  participating={state.participatingCampaignIds.includes(activeCampaign.id)}
                  completedTaskIds={state.completedTasks[activeCampaign.id] ?? []}
                  onBack={() => setActiveView('explore')}
                  onToggleSave={handleToggleSaveCampaign}
                  onToggleTask={handleToggleCampaignTask}
                  onStartParticipating={handleStartParticipating}
                  onOpenClaimFlow={() => setActiveView('overview')}
                  onOpenShield={() => setActiveView('shield')}
                />
              )}

              {activeView === 'calendar' && (
                <CalendarView
                  events={calendarEvents}
                  campaigns={campaigns}
                  onOpenCampaign={handleOpenCampaign}
                />
              )}

              {activeView === 'drops' && (
                <DropsView
                  activeSeasonName={state.activeSeasonName}
                  seasonEndIso={state.seasonEndIso}
                  joinedParticipants={state.joinedParticipants}
                  cohortCap={state.cohortCap}
                  wallet={state.wallet}
                  activeTierId={state.activeTierId}
                  milestones={state.milestones}
                  receipts={state.receipts}
                  onOpenWalletModal={() => setWalletModalOpen(true)}
                  onClaimMilestone={handleClaimMilestone}
                  onGoToMembership={() => setActiveView('membership')}
                  onStartPreClaimFee={() => setContractTier(MEMBERSHIP_TIERS[0])}
                />
              )}

              {activeView === 'shield' && (
                <ShieldView
                  wallet={state.wallet}
                  approvals={state.approvals}
                  lastScanAt={state.lastScanAt}
                  onOpenWalletModal={() => setWalletModalOpen(true)}
                  onRunScan={handleRunScan}
                  onRevokeApproval={handleRevokeApproval}
                />
              )}

              {activeView === 'dashboard' && (
                <DashboardView
                  campaigns={campaigns}
                  wallet={state.wallet}
                  activeTierId={state.activeTierId}
                  approvals={state.approvals}
                  receipts={state.receipts}
                  savedCampaignIds={state.savedCampaignIds}
                  participatingCampaignIds={state.participatingCampaignIds}
                  completedTasks={state.completedTasks}
                  notifications={state.notifications}
                  newsletterEmail={state.newsletterEmail}
                  onToggleSave={handleToggleSaveCampaign}
                  onOpenDetail={handleOpenCampaign}
                  onNavigate={setActiveView}
                  onOpenWalletModal={() => setWalletModalOpen(true)}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                  onResetPreview={handleResetPreview}
                />
              )}

              {activeView === 'membership' && (
                <MembershipView
                  tiers={MEMBERSHIP_TIERS}
                  wallet={state.wallet}
                  activeTierId={state.activeTierId}
                  joinedParticipants={state.joinedParticipants}
                  cohortCap={state.cohortCap}
                  onSelectTierForContract={(tier) => setContractTier(tier)}
                />
              )}

              {activeView === 'console' && (
                <ConsoleView
                  ledger={state.ledger}
                  joinedParticipants={state.joinedParticipants}
                  cohortCap={state.cohortCap}
                  scansCompleted={state.scansCompleted}
                  onResetPreview={handleResetPreview}
                />
              )}

              {activeView === 'admin' && (
                <AdminView
                  campaigns={campaigns}
                  calendarEvents={calendarEvents}
                  onRefreshCatalog={refreshCatalogFromDb}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="relative z-10 overflow-hidden border-t border-white/[0.08] bg-[#09090b]/95 shadow-[0_-1px_0_rgba(212,175,55,0.12)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[760px] h-40 rounded-full blur-[95px]"
            style={{
              background:
                'radial-gradient(ellipse, rgba(212,175,55,0.16) 0%, transparent 72%)',
            }}
          />
          <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/[0.08]">
              <div className="md:col-span-5 space-y-3">
                <div className="inline-flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-full overflow-hidden border border-[#d4af37]/45 bg-[#111114] shrink-0">
                    <img
                      src={ASSET_PATHS.medallion}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-110"
                    />
                  </span>
                  <span className="font-display text-base font-bold tracking-[0.2em] text-[#f4f4f5]">
                    WARD
                  </span>
                </div>
                <p className="text-xs text-[#a1a1aa] leading-relaxed max-w-sm">
                  Curated Web3 airdrop discovery, snapshot calendars, and Wallet Shield approval protection. Exact-amount approvals only — utility allocations are variable and never guaranteed cash returns.
                </p>
              </div>

              <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
                <div className="space-y-2.5">
                  <p className="font-semibold text-[#f4f4f5] uppercase tracking-wider">Platform</p>
                  <ul className="space-y-2 text-[#a1a1aa]">
                    <li>
                      <button type="button" onClick={() => setActiveView('explore')} className="hover:text-white cursor-pointer">
                        Airdrop Explorer
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => setActiveView('calendar')} className="hover:text-white cursor-pointer">
                        Airdrop Calendar
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => setActiveView('drops')} className="hover:text-white cursor-pointer">
                        Monthly Rounds
                      </button>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <p className="font-semibold text-[#f4f4f5] uppercase tracking-wider">Security</p>
                  <ul className="space-y-2 text-[#a1a1aa]">
                    <li>
                      <button type="button" onClick={() => setActiveView('shield')} className="hover:text-white cursor-pointer">
                        Wallet Shield
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => setActiveView('membership')} className="hover:text-white cursor-pointer">
                        Membership
                      </button>
                    </li>
                    <li>
                      <button type="button" onClick={() => setActiveView('dashboard')} className="hover:text-white cursor-pointer">
                        My Dashboard
                      </button>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <p className="font-semibold text-[#f4f4f5] uppercase tracking-wider">Manage</p>
                  <ul className="space-y-2 text-[#a1a1aa]">
                    <li>
                      <button type="button" onClick={() => setActiveView('console')} className="hover:text-white cursor-pointer">
                        Revenue Console
                      </button>
                    </li>
                    {isAdmin && (
                      <li>
                        <button type="button" onClick={() => setActiveView('admin')} className="text-[#e6c968] hover:text-white cursor-pointer">
                          Admin Panel
                        </button>
                      </li>
                    )}
                    <li>
                      <button type="button" onClick={handleResetPreview} className="hover:text-[#e6c968] cursor-pointer">
                        Reset Local Data
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#71717a]">
              <span>© {new Date().getFullYear()} WARD Platform. All rights reserved.</span>
              <span>Supported networks: Base · Ethereum · Arbitrum</span>
            </div>
          </div>
        </footer>

        <WalletModal
          open={walletModalOpen}
          onClose={() => setWalletModalOpen(false)}
          wallet={state.wallet}
          onConnect={handleConnectWallet}
          onDisconnect={handleDisconnectWallet}
          onSwitchChain={handleSwitchChain}
          onResetPreview={handleResetPreview}
        />

        <ContractDrawer
          tier={contractTier}
          wallet={state.wallet}
          onClose={() => setContractTier(null)}
          onNeedWallet={() => setWalletModalOpen(true)}
          onConfirmPurchase={handleConfirmPurchase}
        />
      </div>
    </MotionConfig>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <WardShell />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}

export default App;
