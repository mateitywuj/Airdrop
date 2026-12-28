import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, isFirebaseConfigured, OperationType } from '../firebase';
import type {
  AdminUserRecord,
  AirdropCampaign,
  CalendarEvent,
  CampaignReport,
  ChainId,
  ClaimReceipt,
  MembershipTierId,
  ReportReason,
  ReportStatus,
} from '../types';

function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof ts === 'string') return ts;
  if (typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }
  return 'Recently';
}

function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || `item-${Date.now()}`;
}

export async function upsertUserProfile(
  user: User,
  extras?: {
    linkedWallet?: string;
    preferredChain?: ChainId;
    emailAlerts?: boolean;
    activeTierId?: MembershipTierId | null;
    hasJoinedSeason?: boolean;
  }
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const path = `users/${user.uid}`;
  try {
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: (user.displayName || 'WARD Member').slice(0, 100),
      email: (user.email || '').slice(0, 160),
      photoURL: (user.photoURL || '').slice(0, 500),
      updatedAt: serverTimestamp(),
    };
    if (extras?.linkedWallet !== undefined) payload.linkedWallet = extras.linkedWallet.slice(0, 64);
    if (extras?.preferredChain !== undefined) payload.preferredChain = extras.preferredChain;
    if (extras?.emailAlerts !== undefined) payload.emailAlerts = extras.emailAlerts;
    if (extras?.activeTierId !== undefined) payload.activeTierId = extras.activeTierId;
    if (extras?.hasJoinedSeason !== undefined) payload.hasJoinedSeason = extras.hasJoinedSeason;

    await setDoc(doc(db, 'users', user.uid), payload, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchCampaignsFromDb(): Promise<AirdropCampaign[]> {
  if (!db || !isFirebaseConfigured) return [];
  try {
    const q = query(collection(db, 'campaigns'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        name: String(data.name || ''),
        ticker: String(data.ticker || ''),
        category: (data.category as AirdropCampaign['category']) || 'DeFi',
        chainId: (data.chainId as ChainId) || 'base',
        status: (data.status as AirdropCampaign['status']) || 'ongoing',
        rewardType: (data.rewardType as AirdropCampaign['rewardType']) || 'Token',
        verified: Boolean(data.verified),
        featured: Boolean(data.featured),
        isFlagship: Boolean(data.isFlagship),
        addedDaysAgo: typeof data.addedDaysAgo === 'number' ? data.addedDaysAgo : 1,
        shortDescription: String(data.shortDescription || ''),
        overview: String(data.overview || ''),
        rewardSummary: String(data.rewardSummary || ''),
        deadlineLabel: String(data.deadlineLabel || ''),
        officialUrl: String(data.officialUrl || 'https://ward.app'),
        socialLabel: String(data.socialLabel || ''),
        verificationNote: String(data.verificationNote || ''),
        securityGrade: (data.securityGrade as AirdropCampaign['securityGrade']) || 'Reviewed',
        imageUrl: String(data.imageUrl || ''),
        participantsLabel: String(data.participantsLabel || 'Tracking live'),
        eligibility: data.eligibility ? String(data.eligibility) : undefined,
        tasks: Array.isArray(data.tasks) ? (data.tasks as AirdropCampaign['tasks']) : [],
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'campaigns');
  }
}

export async function saveCampaignToDb(campaign: AirdropCampaign): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const id = sanitizeId(campaign.id || campaign.name);
  const path = `campaigns/${id}`;
  try {
    const payload: Record<string, unknown> = {
      id,
      name: campaign.name.trim().slice(0, 100),
      ticker: campaign.ticker.trim().toUpperCase().slice(0, 16),
      category: campaign.category,
      chainId: campaign.chainId,
      status: campaign.status,
      rewardType: campaign.rewardType,
      verified: Boolean(campaign.verified),
      featured: Boolean(campaign.featured),
      isFlagship: Boolean(campaign.isFlagship),
      addedDaysAgo: Number.isFinite(campaign.addedDaysAgo) ? campaign.addedDaysAgo : 0,
      shortDescription: campaign.shortDescription.trim().slice(0, 400),
      overview: campaign.overview.trim().slice(0, 3000),
      rewardSummary: campaign.rewardSummary.trim().slice(0, 160),
      deadlineLabel: campaign.deadlineLabel.trim().slice(0, 100),
      officialUrl: campaign.officialUrl.trim().slice(0, 400),
      socialLabel: (campaign.socialLabel || '').trim().slice(0, 100),
      verificationNote: (campaign.verificationNote || '').trim().slice(0, 400),
      securityGrade: campaign.securityGrade,
      imageUrl: campaign.imageUrl.trim().slice(0, 600),
      participantsLabel: (campaign.participantsLabel || 'Tracking live').trim().slice(0, 100),
      eligibility: (campaign.eligibility || '').trim().slice(0, 800),
      tasks: (campaign.tasks || []).slice(0, 25),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'campaigns', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCampaignFromDb(campaignId: string): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const path = `campaigns/${campaignId}`;
  try {
    await deleteDoc(doc(db, 'campaigns', campaignId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchCalendarEventsFromDb(): Promise<CalendarEvent[]> {
  if (!db || !isFirebaseConfigured) return [];
  try {
    const q = query(collection(db, 'calendarEvents'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        campaignId: String(data.campaignId || ''),
        title: String(data.title || ''),
        projectName: String(data.projectName || ''),
        dateIso: String(data.dateIso || ''),
        type: (data.type as CalendarEvent['type']) || 'announcement',
        chainId: (data.chainId as ChainId) || 'base',
        summary: String(data.summary || ''),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'calendarEvents');
  }
}

export async function seedInitialCatalogToDb(
  campaigns: AirdropCampaign[],
  events: CalendarEvent[]
): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  try {
    const batch = writeBatch(db);
    for (const c of campaigns) {
      const id = sanitizeId(c.id);
      batch.set(doc(db, 'campaigns', id), {
        id,
        name: c.name.slice(0, 100),
        ticker: c.ticker.slice(0, 16),
        category: c.category,
        chainId: c.chainId,
        status: c.status,
        rewardType: c.rewardType,
        verified: Boolean(c.verified),
        featured: Boolean(c.featured),
        isFlagship: Boolean(c.isFlagship),
        addedDaysAgo: c.addedDaysAgo,
        shortDescription: c.shortDescription.slice(0, 400),
        overview: c.overview.slice(0, 3000),
        rewardSummary: c.rewardSummary.slice(0, 160),
        deadlineLabel: c.deadlineLabel.slice(0, 100),
        officialUrl: c.officialUrl.slice(0, 400),
        socialLabel: (c.socialLabel || '').slice(0, 100),
        verificationNote: (c.verificationNote || '').slice(0, 400),
        securityGrade: c.securityGrade,
        imageUrl: c.imageUrl.slice(0, 600),
        participantsLabel: (c.participantsLabel || 'Tracking live').slice(0, 100),
        eligibility: (c.eligibility || '').slice(0, 800),
        tasks: (c.tasks || []).slice(0, 25),
        updatedAt: serverTimestamp(),
      });
    }
    for (const e of events) {
      const id = sanitizeId(e.id);
      batch.set(doc(db, 'calendarEvents', id), {
        id,
        campaignId: e.campaignId.slice(0, 128),
        title: e.title.slice(0, 140),
        projectName: e.projectName.slice(0, 100),
        dateIso: e.dateIso.slice(0, 40),
        type: e.type,
        chainId: e.chainId,
        summary: e.summary.slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'campaigns+calendarEvents');
  }
}

export async function fetchUserSyncState(uid: string): Promise<{
  savedIds: string[];
  participatingIds: string[];
  completedTasks: Record<string, string[]>;
}> {
  if (!db || !isFirebaseConfigured) {
    return { savedIds: [], participatingIds: [], completedTasks: {} };
  }
  try {
    const [savedSnap, progressSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'saved'), limit(100))),
      getDocs(query(collection(db, 'users', uid, 'progress'), limit(100))),
    ]);

    const savedIds = savedSnap.docs.map((d) => d.id);
    const participatingIds: string[] = [];
    const completedTasks: Record<string, string[]> = {};

    for (const d of progressSnap.docs) {
      const data = d.data() as {
        campaignId?: string;
        participating?: boolean;
        completedTaskIds?: string[];
      };
      const cid = data.campaignId || d.id;
      if (data.participating) participatingIds.push(cid);
      if (Array.isArray(data.completedTaskIds)) {
        completedTasks[cid] = data.completedTaskIds;
      }
    }

    return { savedIds, participatingIds, completedTasks };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
  }
}

export async function toggleSavedCampaignInDb(
  uid: string,
  campaignId: string,
  shouldSave: boolean
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const safeId = sanitizeId(campaignId);
  const path = `users/${uid}/saved/${safeId}`;
  try {
    const ref = doc(db, 'users', uid, 'saved', safeId);
    if (shouldSave) {
      await setDoc(ref, { campaignId: safeId, savedAt: serverTimestamp() });
    } else {
      await deleteDoc(ref);
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCampaignProgressInDb(
  uid: string,
  campaignId: string,
  participating: boolean,
  completedTaskIds: string[]
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const safeId = sanitizeId(campaignId);
  const path = `users/${uid}/progress/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'progress', safeId), {
      campaignId: safeId,
      participating: Boolean(participating),
      completedTaskIds: completedTaskIds.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveClaimReceiptInDb(
  uid: string,
  receipt: ClaimReceipt
): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const safeId = sanitizeId(receipt.id);
  const path = `users/${uid}/claims/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'claims', safeId), {
      id: safeId,
      milestoneId: receipt.milestoneId.slice(0, 128),
      title: receipt.title.slice(0, 160),
      walletAddress: receipt.walletAddress.slice(0, 64),
      tokensClaimed: Math.max(0, receipt.tokensClaimed),
      chainId: receipt.chainId,
      txHash: receipt.txHash.slice(0, 100),
      claimedAt: receipt.claimedAt.slice(0, 64),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function submitCampaignReportInDb(params: {
  campaignId: string;
  campaignName: string;
  user: User;
  reason: ReportReason;
  details: string;
}): Promise<string> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const reportId = `rpt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `reports/${reportId}`;
  try {
    await setDoc(doc(db, 'reports', reportId), {
      campaignId: sanitizeId(params.campaignId),
      campaignName: params.campaignName.trim().slice(0, 100),
      reporterUid: params.user.uid,
      reporterEmail: (params.user.email || '').slice(0, 160),
      reason: params.reason,
      details: params.details.trim().slice(0, 2000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return reportId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchAllReportsForAdmin(): Promise<CampaignReport[]> {
  if (!db || !isFirebaseConfigured) return [];
  try {
    const q = query(collection(db, 'reports'), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        campaignId: String(data.campaignId || ''),
        campaignName: String(data.campaignName || ''),
        reporterUid: String(data.reporterUid || ''),
        reporterEmail: data.reporterEmail ? String(data.reporterEmail) : undefined,
        reason: (data.reason as ReportReason) || 'Other',
        details: String(data.details || ''),
        status: (data.status as ReportStatus) || 'open',
        adminNote: data.adminNote ? String(data.adminNote) : undefined,
        createdAtLabel: formatTimestamp(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reports');
  }
}

export async function fetchMyReports(uid: string): Promise<CampaignReport[]> {
  if (!db || !isFirebaseConfigured) return [];
  try {
    const q = query(
      collection(db, 'reports'),
      where('reporterUid', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        campaignId: String(data.campaignId || ''),
        campaignName: String(data.campaignName || ''),
        reporterUid: String(data.reporterUid || ''),
        reason: (data.reason as ReportReason) || 'Other',
        details: String(data.details || ''),
        status: (data.status as ReportStatus) || 'open',
        createdAtLabel: formatTimestamp(data.createdAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'reports');
  }
}

export async function updateReportStatusInDb(
  reportId: string,
  status: ReportStatus,
  adminNote: string
): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNote: adminNote.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function subscribeNewsletterInDb(email: string): Promise<void> {
  if (!db || !isFirebaseConfigured) return;
  const normalized = email.trim().toLowerCase();
  const safeId = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `newsletterSubscribers/${safeId}`;
  try {
    await setDoc(doc(db, 'newsletterSubscribers', safeId), {
      email: normalized.slice(0, 160),
      subscribedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchNewsletterListForAdmin(): Promise<
  Array<{ id: string; email: string; subscribedAtLabel: string }>
> {
  if (!db || !isFirebaseConfigured) return [];
  try {
    const q = query(collection(db, 'newsletterSubscribers'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        email: String(data.email || ''),
        subscribedAtLabel: formatTimestamp(data.subscribedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'newsletterSubscribers');
  }
}

export async function deleteNewsletterSubscriberFromDb(subscriberId: string): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const path = `newsletterSubscribers/${subscriberId}`;
  try {
    await deleteDoc(doc(db, 'newsletterSubscribers', subscriberId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchUsersListForAdmin(): Promise<AdminUserRecord[]> {
  if (!db || !isFirebaseConfigured) return [];
  try {
    const q = query(collection(db, 'users'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const rawTier = data.activeTierId;
      const activeTierId: MembershipTierId | null =
        rawTier === 'pro' || rawTier === 'founding' || rawTier === 'desk' ? rawTier : null;
      return {
        uid: String(data.uid || d.id),
        displayName: String(data.displayName || 'WARD Member'),
        email: String(data.email || ''),
        photoURL: String(data.photoURL || ''),
        linkedWallet: String(data.linkedWallet || ''),
        preferredChain: (data.preferredChain as ChainId) || 'base',
        emailAlerts: Boolean(data.emailAlerts),
        activeTierId,
        hasJoinedSeason: Boolean(data.hasJoinedSeason),
        updatedAtLabel: formatTimestamp(data.updatedAt),
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function deleteUserProfileFromDb(uid: string): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const path = `users/${uid}`;
  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCalendarEventToDb(event: CalendarEvent): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const id = sanitizeId(event.id || event.title);
  const path = `calendarEvents/${id}`;
  try {
    await setDoc(doc(db, 'calendarEvents', id), {
      id,
      campaignId: (event.campaignId || '').trim().slice(0, 128),
      title: event.title.trim().slice(0, 140),
      projectName: event.projectName.trim().slice(0, 100),
      dateIso: event.dateIso.trim().slice(0, 40),
      type: event.type,
      chainId: event.chainId,
      summary: event.summary.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCalendarEventFromDb(eventId: string): Promise<void> {
  if (!db || !isFirebaseConfigured) {
    throw new Error('Firebase is not configured yet.');
  }
  const path = `calendarEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'calendarEvents', eventId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
