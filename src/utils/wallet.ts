import { SUPPORTED_CHAINS } from '../config/contracts';
import type { ChainId } from '../types';

interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | Record<string, unknown> }) => Promise<unknown>;
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
}

function getInjectedProvider(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null;
  const candidate = (window as Window & { ethereum?: Eip1193Provider }).ethereum;
  return candidate && typeof candidate.request === 'function' ? candidate : null;
}

export function hasInjectedWallet(): boolean {
  return getInjectedProvider() !== null;
}

export function isMobileBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
}

export function isIosBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return (
    /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function mapHexToChainId(hexId: string): ChainId {
  const normalized = hexId.toLowerCase();
  if (normalized === '0x1') return 'ethereum';
  if (normalized === '0xa4b1') return 'arbitrum';
  return 'base';
}

export async function connectInjectedWallet(): Promise<{
  address: string;
  chainId: ChainId;
}> {
  const provider = getInjectedProvider();
  if (!provider) {
    throw new Error('No browser wallet detected. Install MetaMask or Coinbase Wallet, or inspect with the preview wallet.');
  }

  const accounts = (await provider.request({ method: 'eth_requestAccounts' })) as string[];
  if (!Array.isArray(accounts) || !accounts[0]) {
    throw new Error('Wallet connection was cancelled before returning an account.');
  }

  const hexChainId = (await provider.request({ method: 'eth_chainId' })) as string;
  return {
    address: accounts[0],
    chainId: mapHexToChainId(hexChainId || '0x2105'),
  };
}

export async function switchInjectedChain(chainId: ChainId): Promise<void> {
  const provider = getInjectedProvider();
  if (!provider) return;
  const target = SUPPORTED_CHAINS[chainId];

  try {
    await provider.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: target.hexChainId }],
    });
  } catch (err) {
    const code = (err as { code?: number })?.code;
    if (code === 4902) {
      await provider.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: target.hexChainId,
            chainName: target.name,
            nativeCurrency: {
              name: target.nativeSymbol,
              symbol: target.nativeSymbol,
              decimals: 18,
            },
            rpcUrls: [target.rpcUrl],
            blockExplorerUrls: [target.explorerUrl],
          },
        ],
      });
    } else {
      throw err;
    }
  }
}
