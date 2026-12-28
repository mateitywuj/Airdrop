import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyApprovalRevoke,
  buildLedgerCsv,
  buildMobileWalletLinks,
  computeAssetQuote,
  computeCampaignTaskProgress,
  computeCohortProgress,
  computeFounderMetrics,
  computeSecurityScore,
  filterAndGroupCalendarEvents,
  filterAndSortCampaigns,
  formatExactApproval,
  getCampaignStatusLabel,
  getCountdownParts,
  isValidNewsletterEmail,
  shortenAddress,
  validateReportDetails,
} from './wardLogic';
import type { AirdropCampaign, CalendarEvent, RevenueLedgerEntry, TokenApproval } from '../types';

test('getCountdownParts formats active future timestamps and clamps expired dates', () => {
  const now = Date.UTC(2026, 0, 1, 0, 0, 0);
  const future = new Date(now + (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000).toISOString();
  const active = getCountdownParts(future, now);
  assert.equal(active.expired, false);
  assert.equal(active.days, '02');
  assert.equal(active.hours, '03');
  assert.equal(active.minutes, '04');
  assert.equal(active.seconds, '05');

  const past = new Date(now - 5000).toISOString();
  const expired = getCountdownParts(past, now);
  assert.equal(expired.expired, true);
  assert.equal(expired.days, '00');
  assert.equal(expired.seconds, '00');
});

test('shortenAddress truncates EVM addresses safely', () => {
  assert.equal(
    shortenAddress('0x71C9F4bA28E1D04A98E6C5bB7a340E9209f2A4e9'),
    '0x71C9...A4e9'
  );
  assert.equal(shortenAddress(''), 'Not connected');
});

test('computeSecurityScore and applyApprovalRevoke update score and exposure accurately', () => {
  const sample: TokenApproval[] = [
    {
      id: 'a1',
      tokenSymbol: 'USDC',
      tokenName: 'USD Coin',
      spenderName: 'Legacy Router',
      spenderAddress: '0x1111000000000000000000000000000000001111',
      allowanceLabel: 'Unlimited',
      isUnlimited: true,
      risk: 'high',
      riskReason: 'Unlimited spender allowance on inactive router.',
      chainId: 'base',
      lastUpdated: '2026-11-12',
      estimatedExposureUsd: 4200,
      revoked: false,
    },
    {
      id: 'a2',
      tokenSymbol: 'WETH',
      tokenName: 'Wrapped Ether',
      spenderName: 'Verified Bridge',
      spenderAddress: '0x2222000000000000000000000000000000002222',
      allowanceLabel: '1.25 WETH',
      isUnlimited: false,
      risk: 'low',
      riskReason: 'Bounded allowance.',
      chainId: 'base',
      lastUpdated: '2026-12-01',
      estimatedExposureUsd: 350,
      revoked: false,
    },
  ];

  const before = computeSecurityScore(sample);
  assert.equal(before.score, 75);
  assert.equal(before.grade, 'Caution');
  assert.equal(before.highRiskCount, 1);
  assert.equal(before.exposureUsd, 4550);

  const afterRevoke = applyApprovalRevoke(sample, 'a1');
  const after = computeSecurityScore(afterRevoke);
  assert.equal(after.score, 97);
  assert.equal(after.grade, 'Strong');
  assert.equal(after.activeCount, 1);
  assert.equal(after.exposureUsd, 350);
  assert.equal(afterRevoke[0].revoked, true);
});

test('computeCohortProgress clamps safely and computes remaining seats', () => {
  const open = computeCohortProgress(312, 500);
  assert.equal(open.percent, 62.4);
  assert.equal(open.remaining, 188);
  assert.equal(open.isFull, false);

  const full = computeCohortProgress(540, 500);
  assert.equal(full.percent, 100);
  assert.equal(full.remaining, 0);
  assert.equal(full.isFull, true);
});

test('formatExactApproval produces explicit exact-amount spend labels', () => {
  assert.equal(formatExactApproval(499, 'USDC'), '499.00 USDC');
  assert.equal(formatExactApproval(1499, 'USDC'), '1,499.00 USDC');
});

test('computeFounderMetrics and buildLedgerCsv aggregate membership revenue cleanly', () => {
  const ledger: RevenueLedgerEntry[] = [
    {
      id: 'l1',
      kind: 'membership',
      label: 'Founding Shield Pass',
      walletAddress: '0xAAAA00000000000000000000000000000000AAAA',
      chainId: 'base',
      amountUsd: 499,
      tierId: 'founding',
      txHash: '0x123',
      createdAt: '2026-12-20T12:00:00Z',
    },
    {
      id: 'l2',
      kind: 'membership',
      label: 'Shield Pro Pass',
      walletAddress: '0xBBBB00000000000000000000000000000000BBBB',
      chainId: 'ethereum',
      amountUsd: 299,
      tierId: 'pro',
      txHash: '0x456',
      createdAt: '2026-12-21T15:30:00Z',
    },
    {
      id: 'l3',
      kind: 'genesis_claim',
      label: 'Season 1 Immediate Claim',
      walletAddress: '0xAAAA00000000000000000000000000000000AAAA',
      chainId: 'base',
      amountUsd: 0,
      txHash: '0x789',
      createdAt: '2026-12-21T16:00:00Z',
    },
  ];

  const metrics = computeFounderMetrics(ledger, 10000);
  assert.equal(metrics.totalRevenueUsd, 798);
  assert.equal(metrics.membershipSalesCount, 2);
  assert.equal(metrics.revenueByTier.founding, 499);
  assert.equal(metrics.revenueByTier.pro, 299);
  assert.equal(metrics.countByTier.founding, 1);
  assert.equal(metrics.averageOrderUsd, 399);
  assert.equal(metrics.progressToMilestonePct, 8);

  const csv = buildLedgerCsv(ledger);
  assert.ok(csv.includes('Date,Type,Item,Wallet,Network,Amount (USD),Tx Hash'));
  assert.ok(csv.includes('Founding Shield Pass'));
  assert.ok(csv.includes('499.00'));
});

test('computeAssetQuote converts USD pass prices cleanly for USDC, USDT, and ETH', () => {
  const usdc = computeAssetQuote(499, 'USDC', 3250);
  assert.equal(usdc.formatted, '499.00 USDC');
  assert.equal(usdc.isNative, false);

  const usdt = computeAssetQuote(1499, 'USDT', 3250);
  assert.equal(usdt.formatted, '1,499.00 USDT');
  assert.equal(usdt.isNative, false);

  const eth = computeAssetQuote(499, 'ETH', 3250);
  assert.equal(eth.formatted, '0.1535 ETH');
  assert.equal(eth.isNative, true);
  assert.ok(eth.rateNote.includes('3,250'));
});

test('buildMobileWalletLinks produces valid deep-link URLs for mobile EVM wallets', () => {
  const links = buildMobileWalletLinks('https://example.app/ward?tab=claim');
  assert.equal(links.length, 4);
  const metamask = links.find((l) => l.id === 'metamask');
  const coinbase = links.find((l) => l.id === 'coinbase');
  const trust = links.find((l) => l.id === 'trust');
  const rainbow = links.find((l) => l.id === 'rainbow');
  assert.equal(metamask?.href, 'https://metamask.app.link/dapp/example.app/ward?tab=claim');
  assert.ok(coinbase?.href.includes(encodeURIComponent('https://example.app/ward?tab=claim')));
  assert.ok(trust?.href.includes('open_url?coin_id=60&url='));
  assert.ok(!trust?.nativeSchemeHref.startsWith('trust://'));
  assert.equal(trust?.nativeSchemeHref, trust?.href);
  assert.equal(trust?.preferWalletConnectOnIos, true);
  assert.ok(rainbow?.href.includes('rnbwapp.com/dapp?url='));
});

test('filterAndSortCampaigns filters by query, chain, status, rewardType, and sorts deterministically', () => {
  const sample: AirdropCampaign[] = [
    {
      id: 'c1',
      name: 'Zeta Bridge',
      ticker: 'ZET',
      category: 'Infrastructure',
      chainId: 'base',
      status: 'ongoing',
      rewardType: 'Points',
      verified: true,
      featured: false,
      addedDaysAgo: 3,
      shortDescription: 'Fast rollup bridge',
      overview: '',
      rewardSummary: '',
      deadlineLabel: '',
      officialUrl: '',
      socialLabel: '',
      verificationNote: '',
      securityGrade: 'Verified',
      imageUrl: '',
      participantsLabel: '',
      tasks: [],
    },
    {
      id: 'c2',
      name: 'Alpha Shield',
      ticker: 'ALP',
      category: 'Security',
      chainId: 'base',
      status: 'claim_live',
      rewardType: 'Token',
      verified: true,
      featured: true,
      isFlagship: true,
      addedDaysAgo: 1,
      shortDescription: 'Approval safety suite',
      overview: '',
      rewardSummary: '',
      deadlineLabel: '',
      officialUrl: '',
      socialLabel: '',
      verificationNote: '',
      securityGrade: 'Verified',
      imageUrl: '',
      participantsLabel: '',
      tasks: [],
    },
    {
      id: 'c3',
      name: 'Beta Arena',
      ticker: 'BET',
      category: 'Gaming',
      chainId: 'arbitrum',
      status: 'upcoming',
      rewardType: 'NFT',
      verified: false,
      featured: false,
      addedDaysAgo: 2,
      shortDescription: 'Competitive arena relic',
      overview: '',
      rewardSummary: '',
      deadlineLabel: '',
      officialUrl: '',
      socialLabel: '',
      verificationNote: '',
      securityGrade: 'Monitor',
      imageUrl: '',
      participantsLabel: '',
      tasks: [],
    },
  ];

  const baseLive = filterAndSortCampaigns(sample, { chainId: 'base' });
  assert.equal(baseLive.length, 2);
  assert.equal(baseLive[0].id, 'c2');

  const claimOnly = filterAndSortCampaigns(sample, { status: 'claim_live', rewardType: 'Token' });
  assert.equal(claimOnly.length, 1);
  assert.equal(claimOnly[0].id, 'c2');

  const queryMatch = filterAndSortCampaigns(sample, { query: 'bridge' });
  assert.equal(queryMatch.length, 1);
  assert.equal(queryMatch[0].id, 'c1');

  const byName = filterAndSortCampaigns(sample, { sortBy: 'name' });
  assert.equal(byName[0].id, 'c2');
  assert.equal(byName[2].id, 'c1');

  assert.equal(getCampaignStatusLabel('claim_live'), 'Claim Live');
  assert.equal(getCampaignStatusLabel('potential'), 'Potential');
});

test('filterAndGroupCalendarEvents groups chronologically and filters by event type', () => {
  const events: CalendarEvent[] = [
    {
      id: 'e1',
      campaignId: 'c1',
      title: 'Feb Deadline',
      projectName: 'Zeta',
      dateIso: '2027-02-10',
      type: 'deadline',
      chainId: 'base',
      summary: '',
    },
    {
      id: 'e2',
      campaignId: 'c2',
      title: 'Jan Snapshot',
      projectName: 'Alpha',
      dateIso: '2027-01-15',
      type: 'snapshot',
      chainId: 'base',
      summary: '',
    },
    {
      id: 'e3',
      campaignId: 'c3',
      title: 'Jan Deadline',
      projectName: 'Beta',
      dateIso: '2027-01-22',
      type: 'deadline',
      chainId: 'arbitrum',
      summary: '',
    },
  ];

  const grouped = filterAndGroupCalendarEvents(events);
  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].monthLabel, 'January 2027');
  assert.equal(grouped[0].events[0].id, 'e2');

  const deadlinesOnly = filterAndGroupCalendarEvents(events, 'deadline', 'arbitrum');
  assert.equal(deadlinesOnly.length, 1);
  assert.equal(deadlinesOnly[0].events[0].id, 'e3');
});

test('computeCampaignTaskProgress, newsletter email, and report details validate accurately', () => {
  const half = computeCampaignTaskProgress(['t1'], 2);
  assert.equal(half.completed, 1);
  assert.equal(half.percent, 50);
  assert.equal(half.isComplete, false);

  const done = computeCampaignTaskProgress(['t1', 't2', 't3'], 3);
  assert.equal(done.percent, 100);
  assert.equal(done.isComplete, true);

  assert.equal(isValidNewsletterEmail('alex@ward.app'), true);
  assert.equal(isValidNewsletterEmail('not-an-email'), false);
  assert.equal(isValidNewsletterEmail(''), false);

  assert.equal(validateReportDetails('short').valid, false);
  assert.equal(validateReportDetails('Suspicious phishing redirect URL on task 2.').valid, true);
});
