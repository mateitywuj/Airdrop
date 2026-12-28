import { createAppKit } from '@reown/appkit/react';
import { EthersAdapter } from '@reown/appkit-adapter-ethers';
import { arbitrum, base, mainnet } from '@reown/appkit/networks';
import { JsonRpcProvider, formatEther } from 'ethers';
import { SUPPORTED_CHAINS } from './contracts';
import type { ChainId } from '../types';

const REOWN_PROJECT_ID =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_REOWN_PROJECT_ID) || '';

let appKitInstance: ReturnType<typeof createAppKit> | null = null;

export function isReownConfigured(): boolean {
  return REOWN_PROJECT_ID.trim().length > 8;
}

export const FEATURED_WALLET_IDS = {
  trust: '4622a2b2d6af1c9844944291e5e7351a6aa24cd7b23099efac1b2fd875da31a0',
  metamask: 'c57ca95b47569778a828d19178114f4db188b89b763c899ba0be274e97267d96',
  coinbase: 'fd20dc426fb37566d803205b19bbc1d4096b248ac04548e3cfb6b3a38bd033aa',
  rainbow: '1ae92b26df02f0abca6304df07debccd18262fdf5fe82daa81593582dac9a369',
} as const;

export function isPrivateDevPreviewUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return /^ais-dev-/i.test(window.location.hostname);
}

export function initAppKit(): ReturnType<typeof createAppKit> | null {
  if (typeof window === 'undefined' || !isReownConfigured()) return null;
  if (appKitInstance) return appKitInstance;

  const origin = window.location.origin;

  appKitInstance = createAppKit({
    adapters: [new EthersAdapter()],
    networks: [base, mainnet, arbitrum],
    defaultNetwork: base,
    projectId: REOWN_PROJECT_ID,
    metadata: {
      name: 'WARD',
      description: 'Season Airdrop & Wallet Shield',
      url: origin,
      icons: [`${origin}/src/assets/images/ward_medallion_1798412953437.jpg`],
    },
    featuredWalletIds: [
      FEATURED_WALLET_IDS.trust,
      FEATURED_WALLET_IDS.metamask,
      FEATURED_WALLET_IDS.coinbase,
      FEATURED_WALLET_IDS.rainbow,
    ],
    allWallets: 'SHOW',
    enableEIP6963: true,
    enableInjected: true,
    enableCoinbase: true,
    features: {
      analytics: false,
      email: false,
      socials: false,
    },
    themeMode: 'dark',
    themeVariables: {
      '--w3m-accent': '#d4af37',
      '--w3m-color-mix': '#09090b',
      '--w3m-color-mix-strength': 20,
      '--w3m-border-radius-master': '2px',
    },
  });

  return appKitInstance;
}

export async function openReownModal(view: 'Connect' | 'AllWallets' = 'Connect'): Promise<void> {
  const modal = initAppKit();
  if (!modal) {
    throw new Error('WalletConnect is not configured. Check VITE_REOWN_PROJECT_ID.');
  }
  await modal.open({ view });
}

export async function disconnectReownWallet(): Promise<void> {
  const modal = initAppKit();
  if (!modal) return;
  try {
    await modal.disconnect();
  } catch {
    // Ignore disconnect errors when no active Reown session exists.
  }
}

export function mapNumericChainIdToApp(chainId?: number | string): ChainId {
  const numeric = Number(chainId);
  if (numeric === 1) return 'ethereum';
  if (numeric === 42161) return 'arbitrum';
  return 'base';
}

export async function fetchLiveBaseEthBalance(address: string): Promise<string | null> {
  if (!address || !address.startsWith('0x')) return null;
  try {
    const provider = new JsonRpcProvider(SUPPORTED_CHAINS.base.rpcUrl);
    const balanceWei = await provider.getBalance(address);
    const formatted = Number(formatEther(balanceWei));
    return `${formatted.toFixed(formatted >= 1 ? 3 : 4)} ETH`;
  } catch {
    return null;
  }
}
