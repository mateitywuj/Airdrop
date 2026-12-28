import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  LogOut,
  RotateCcw,
  Shield,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  fetchLiveBaseEthBalance,
  isPrivateDevPreviewUrl,
  isReownConfigured,
  openReownModal,
} from '../config/appkit';
import { CHAIN_LIST, DEMO_WALLET_ADDRESS, SUPPORTED_CHAINS } from '../config/contracts';
import type { ChainId, WalletSession } from '../types';
import {
  connectInjectedWallet,
  hasInjectedWallet,
  isIosBrowser,
  isMobileBrowser,
  switchInjectedChain,
} from '../utils/wallet';
import { buildMobileWalletLinks, shortenAddress } from '../utils/wardLogic';
import { StagedProgress, type StagedPhase } from './StagedProgress';
import { WalletBrandLogo } from './WalletBrandLogo';

interface WalletModalProps {
  open: boolean;
  onClose: () => void;
  wallet: WalletSession | null;
  onConnect: (session: WalletSession) => void;
  onDisconnect: () => void;
  onSwitchChain: (chainId: ChainId) => void;
  onResetPreview: () => void;
}

const PREVIEW_CONNECT_PHASES: StagedPhase[] = [
  {
    label: 'Opening preview session',
    detail: 'Initializing a read-only local wallet snapshot with zero signing.',
    durationMs: 420,
  },
  {
    label: 'Syncing network state',
    detail: 'Loading Season 01 cohort status and Base network settings.',
    durationMs: 430,
  },
];

export function WalletModal({
  open,
  onClose,
  wallet,
  onConnect,
  onDisconnect,
  onSwitchChain,
  onResetPreview,
}: WalletModalProps) {
  const [busy, setBusy] = useState(false);
  const [previewPhase, setPreviewPhase] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedDappUrl, setCopiedDappUrl] = useState(false);
  const [showMobileLinks, setShowMobileLinks] = useState(false);
  const [liveBalance, setLiveBalance] = useState<string | null>(null);
  const timersRef = useRef<number[]>([]);

  const injectedAvailable = hasInjectedWallet();
  const reownReady = isReownConfigured();
  const isMobile = isMobileBrowser();
  const isIos = isIosBrowser();
  const isDevPreview = isPrivateDevPreviewUrl();
  const dappUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://ward.app';
    return window.location.href;
  }, [open]);
  const mobileLinks = useMemo(() => buildMobileWalletLinks(dappUrl), [dappUrl]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    if (open) {
      setShowMobileLinks(isMobile && !injectedAvailable);
      setPreviewPhase(null);
      setError(null);
    } else {
      clearTimers();
    }
    return () => clearTimers();
  }, [open, isMobile, injectedAvailable]);

  useEffect(() => {
    let cancelled = false;
    if (open && wallet?.mode === 'live') {
      setLiveBalance(null);
      fetchLiveBaseEthBalance(wallet.address).then((bal) => {
        if (!cancelled) setLiveBalance(bal);
      });
    } else {
      setLiveBalance(null);
    }
    return () => {
      cancelled = true;
    };
  }, [open, wallet?.mode, wallet?.address]);

  const handleWalletConnect = async () => {
    setError(null);
    setBusy(true);
    try {
      await openReownModal('Connect');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open WalletConnect modal.');
    } finally {
      setBusy(false);
    }
  };

  const handleBrowserConnect = async () => {
    setError(null);
    setBusy(true);
    try {
      const result = await connectInjectedWallet();
      onConnect({
        address: result.address,
        chainId: result.chainId,
        mode: 'live',
        source: 'injected',
        connectedAt: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect wallet.');
    } finally {
      setBusy(false);
    }
  };

  const handleDemoConnect = () => {
    if (previewPhase !== null) return;
    setError(null);
    clearTimers();
    setPreviewPhase(0);

    const t1 = window.setTimeout(() => {
      setPreviewPhase(1);
    }, PREVIEW_CONNECT_PHASES[0].durationMs);

    const t2 = window.setTimeout(() => {
      setPreviewPhase(null);
      onConnect({
        address: DEMO_WALLET_ADDRESS,
        chainId: 'base',
        mode: 'preview',
        source: 'preview',
        connectedAt: new Date().toISOString(),
      });
      onClose();
    }, PREVIEW_CONNECT_PHASES[0].durationMs + PREVIEW_CONNECT_PHASES[1].durationMs);

    timersRef.current = [t1, t2];
  };

  const handleChainClick = async (chainId: ChainId) => {
    setError(null);
    if (wallet?.mode === 'live') {
      try {
        await switchInjectedChain(chainId);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Network switch was rejected.');
        return;
      }
    }
    onSwitchChain(chainId);
  };

  const handleCopy = async () => {
    if (!wallet) return;
    try {
      await navigator.clipboard.writeText(wallet.address);
      setCopied(true);
      const id = window.setTimeout(() => setCopied(false), 1600);
      timersRef.current.push(id);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyDappUrl = async () => {
    try {
      await navigator.clipboard.writeText(dappUrl);
      setCopiedDappUrl(true);
      const id = window.setTimeout(() => setCopiedDappUrl(false), 1800);
      timersRef.current.push(id);
    } catch {
      setCopiedDappUrl(false);
    }
  };

  const handleOpenMobileWallet = async (
    e: React.MouseEvent<HTMLAnchorElement>,
    walletLink: ReturnType<typeof buildMobileWalletLinks>[number]
  ) => {
    // Trust Wallet blocks direct open_url deep links on iOS; use WalletConnect pairing instead.
    if (walletLink.preferWalletConnectOnIos && (isIos || (isMobile && reownReady))) {
      e.preventDefault();
      if (reownReady) {
        await handleWalletConnect();
        return;
      }
      try {
        await navigator.clipboard.writeText(dappUrl);
        setCopiedDappUrl(true);
        const id = window.setTimeout(() => setCopiedDappUrl(false), 2200);
        timersRef.current.push(id);
      } catch {
        // Ignore clipboard errors in restricted browsers.
      }
      setError(
        `${walletLink.name} blocks direct deep links on iOS. Link copied — paste it into ${walletLink.name}'s built-in browser.`
      );
      return;
    }

    // For MetaMask, Coinbase Wallet, and Rainbow, allow the native <a href target="_top">
    // gesture to fire directly so iOS Safari and Android Chrome do not block the app switch.
  };

  const handleReset = () => {
    clearTimers();
    setPreviewPhase(null);
    onResetPreview();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wallet-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={previewPhase !== null ? undefined : onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md max-h-[92vh] overflow-y-auto rounded-xl border border-white/[0.08] bg-[#111114] p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="wallet-modal-title" className="font-display text-xl font-semibold text-zinc-100">
                  {wallet ? 'Wallet Session' : 'Connect Wallet'}
                </h2>
                <p className="mt-1 text-sm text-zinc-400">
                  {wallet
                    ? 'Switch networks, disconnect, or reset your local session anytime.'
                    : 'Scan with WalletConnect, use your browser wallet, or tap a mobile app.'}
                </p>
              </div>
              <button
                type="button"
                disabled={previewPhase !== null}
                onClick={onClose}
                aria-label="Close wallet dialog"
                className="rounded-md p-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100 disabled:opacity-40 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {wallet ? (
              <div className="mt-6 space-y-5">
                <div className="rounded-lg border border-white/[0.08] bg-[#0b0b0e] p-4">
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
                    <span>{wallet.mode === 'live' ? 'Live Connected Wallet' : 'Preview Wallet'}</span>
                    <span>{SUPPORTED_CHAINS[wallet.chainId].name}</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <span className="font-mono-tabular text-base font-medium text-zinc-100">
                      {shortenAddress(wallet.address)}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#d4af37] hover:text-[#e6c968] cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <ExternalLink className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy address'}
                    </button>
                  </div>
                  {wallet.mode === 'live' && liveBalance && (
                    <p className="mt-2 border-t border-white/[0.06] pt-2 text-xs text-zinc-400">
                      Base balance:{' '}
                      <span className="font-mono-tabular text-[#10b981]">{liveBalance}</span>
                    </p>
                  )}
                </div>

                <div>
                  <p className="mb-2 text-xs font-medium text-zinc-400">Select network</p>
                  <div className="grid grid-cols-3 gap-2">
                    {CHAIN_LIST.map((chain) => {
                      const active = wallet.chainId === chain.id;
                      return (
                        <button
                          key={chain.id}
                          type="button"
                          onClick={() => handleChainClick(chain.id)}
                          className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#d4af37] bg-[#d4af37]/12 text-[#e6c968]'
                              : 'border-white/[0.08] bg-[#17171c] text-zinc-300 hover:border-white/[0.2]'
                          }`}
                        >
                          {chain.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs text-amber-400">
                    {error}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onDisconnect();
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-white/[0.08] px-4 py-2.5 text-xs font-semibold text-zinc-200 hover:border-red-400/50 hover:text-red-300 transition-colors cursor-pointer min-h-[42px]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Disconnect
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-white/[0.08] px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:border-[#d4af37]/60 hover:text-[#e6c968] transition-colors cursor-pointer min-h-[42px]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Preview
                  </button>
                </div>
              </div>
            ) : previewPhase !== null ? (
              <div className="mt-7 rounded-lg border border-white/[0.08] bg-[#0b0b0e] p-5">
                <StagedProgress phases={PREVIEW_CONNECT_PHASES} activeIndex={previewPhase} />
              </div>
            ) : (
              <div className="mt-4 sm:mt-6 space-y-2.5 sm:space-y-3">
                {reownReady && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleWalletConnect}
                    className="flex w-full items-center justify-between rounded-lg border border-[#d4af37]/60 bg-[#d4af37]/[0.12] px-3.5 py-2.5 sm:px-4 sm:py-3.5 text-left transition-colors hover:bg-[#d4af37]/[0.18] disabled:opacity-60 cursor-pointer min-h-[52px]"
                  >
                    <span className="flex items-center gap-3">
                      <WalletBrandLogo id="walletconnect" size={30} />
                      <span>
                        <span className="block text-sm font-semibold text-white">
                          WalletConnect (All Wallets)
                        </span>
                        <span className="block text-xs text-zinc-300">
                          Trust, MetaMask, Coinbase &amp; Rainbow pinned first
                        </span>
                      </span>
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleBrowserConnect}
                  className="flex w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#17171c] px-3.5 py-2.5 sm:px-4 sm:py-3.5 text-left transition-colors hover:border-[#d4af37]/60 disabled:opacity-60 cursor-pointer min-h-[50px]"
                >
                  <span className="flex items-center gap-3">
                    <Wallet className="h-4 w-4 text-[#d4af37] shrink-0" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-semibold text-zinc-100">
                        {busy ? 'Requesting wallet...' : 'Browser Wallet (EVM)'}
                      </span>
                      <span className="block text-xs text-zinc-400">
                        {injectedAvailable
                          ? 'MetaMask, Coinbase, Trust, or installed provider'
                          : 'Requires an installed EVM wallet extension'}
                      </span>
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDemoConnect}
                  className="flex w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#111114] px-3.5 py-2.5 sm:px-4 sm:py-3.5 text-left transition-colors hover:border-[#d4af37]/50 cursor-pointer min-h-[48px]"
                >
                  <span className="flex items-center gap-3">
                    <Shield className="h-4 w-4 text-zinc-300 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="block text-sm font-semibold text-zinc-100">
                        Inspect Preview Wallet
                      </span>
                      <span className="block text-xs text-zinc-400">
                        Test scans, asset selector, and staged claims safely
                      </span>
                    </span>
                  </span>
                </button>

                {/* Mobile Wallet Deep Links */}
                <div className="pt-2">
                  <button
                    type="button"
                    aria-expanded={showMobileLinks}
                    onClick={() => setShowMobileLinks((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-lg border border-white/[0.08] bg-[#0c0c10] px-4 py-2.5 text-xs font-medium text-zinc-300 hover:border-white/[0.18] hover:text-zinc-100 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Smartphone className="h-3.5 w-3.5 text-[#d4af37]" aria-hidden="true" />
                      Direct mobile wallet deep links
                    </span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-zinc-400 transition-transform duration-200 ${
                        showMobileLinks ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {showMobileLinks && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {mobileLinks.map((walletLink) => {
                            const useWalletConnect =
                              Boolean(walletLink.preferWalletConnectOnIos) &&
                              (isIos || (isMobile && reownReady));
                            const subtitle = useWalletConnect
                              ? reownReady
                                ? 'Connect via WalletConnect'
                                : 'Copy URL for app browser'
                              : walletLink.subtitle;
                            const targetHref =
                              isIos || isMobile ? walletLink.nativeSchemeHref : walletLink.href;
                            return (
                              <a
                                key={walletLink.id}
                                href={targetHref}
                                target="_top"
                                rel="noopener noreferrer"
                                onClick={(e) => {
                                  void handleOpenMobileWallet(e, walletLink);
                                }}
                                className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.08] bg-[#17171c] px-3 py-2 text-left hover:border-[#d4af37]/50 active:scale-[0.99] transition"
                              >
                                <span className="flex items-center gap-2.5 min-w-0">
                                  <WalletBrandLogo id={walletLink.id} size={30} />
                                  <span className="min-w-0">
                                    <span className="block text-xs font-semibold text-zinc-100 truncate">
                                      {walletLink.name}
                                    </span>
                                    <span className="block text-[11px] text-zinc-400 truncate">
                                      {subtitle}
                                    </span>
                                  </span>
                                </span>
                                <ExternalLink className="h-3 w-3 text-zinc-500 shrink-0" aria-hidden="true" />
                              </a>
                            );
                          })}
                        </div>
                        {isDevPreview && (
                          <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-snug text-amber-200">
                            You&apos;re on a private dev link. External wallet browsers can&apos;t log into it — use{' '}
                            <strong className="font-semibold text-amber-100">WalletConnect</strong> above or open the public Shared App URL.
                          </p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-[#0b0b0e] px-3 py-2">
                          <p className="text-[11px] text-zinc-400 leading-snug">
                            Or copy this link and paste it inside your wallet&apos;s built-in browser:
                          </p>
                          <button
                            type="button"
                            onClick={handleCopyDappUrl}
                            className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#d4af37]/35 bg-[#d4af37]/10 px-2.5 py-1 text-[11px] font-medium text-[#f3dc92] hover:bg-[#d4af37]/20 cursor-pointer"
                          >
                            {copiedDappUrl ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            {copiedDappUrl ? 'Copied' : 'Copy URL'}
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {error && (
                  <p role="alert" className="pt-1 text-xs leading-relaxed text-amber-400">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-between gap-4 border-t border-white/[0.08] pt-3 mt-2 text-[11px] text-zinc-500">
                  <span>No seed phrases or unlimited approvals.</span>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-1 text-zinc-400 hover:text-[#e6c968] whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Reset Preview
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
