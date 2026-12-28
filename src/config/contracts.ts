import type { ChainConfig, ChainId } from '../types';

/**
 * Network registry and smart-contract integration hook points.
 * Replace placeholder addresses with your deployed, audited contract addresses
 * before switching from preview/simulation mode to live on-chain settlement.
 */
const BASE_RPC_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BASE_RPC_URL) ||
  'https://mainnet.base.org';

export const SUPPORTED_CHAINS: Record<ChainId, ChainConfig> = {
  base: {
    id: 'base',
    name: 'Base',
    hexChainId: '0x2105',
    decimalChainId: 8453,
    nativeSymbol: 'ETH',
    rpcUrl: BASE_RPC_URL,
    explorerUrl: 'https://basescan.org',
    usdcAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    usdtAddress: '0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2',
    membershipContract: '0x0000000000000000000000000000000000000000',
    distributorContract: '0x0000000000000000000000000000000000000000',
    // Paste your dedicated public Ethereum/Base 0x... treasury address here before going live.
    treasuryAddress: '0x0000000000000000000000000000000000000000',
  },
  ethereum: {
    id: 'ethereum',
    name: 'Ethereum',
    hexChainId: '0x1',
    decimalChainId: 1,
    nativeSymbol: 'ETH',
    rpcUrl: 'https://cloudflare-eth.com',
    explorerUrl: 'https://etherscan.io',
    usdcAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    usdtAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    membershipContract: '0x0000000000000000000000000000000000000000',
    distributorContract: '0x0000000000000000000000000000000000000000',
    treasuryAddress: '0x0000000000000000000000000000000000000000',
  },
  arbitrum: {
    id: 'arbitrum',
    name: 'Arbitrum',
    hexChainId: '0xa4b1',
    decimalChainId: 42161,
    nativeSymbol: 'ETH',
    rpcUrl: 'https://arb1.arbitrum.io/rpc',
    explorerUrl: 'https://arbiscan.io',
    usdcAddress: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    usdtAddress: '0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9',
    membershipContract: '0x0000000000000000000000000000000000000000',
    distributorContract: '0x0000000000000000000000000000000000000000',
    treasuryAddress: '0x0000000000000000000000000000000000000000',
  },
};

export const CHAIN_LIST: ChainConfig[] = Object.values(SUPPORTED_CHAINS);

export const PAYMENT_ASSETS: Array<{
  symbol: 'USDC' | 'USDT' | 'ETH';
  name: string;
  note: string;
}> = [
  { symbol: 'USDC', name: 'USD Coin', note: 'Recommended stablecoin' },
  { symbol: 'USDT', name: 'Tether USD', note: 'ERC-20 stablecoin' },
  { symbol: 'ETH', name: 'Ether', note: 'Native asset (preview rate)' },
];

export const ETH_REFERENCE_USD = 3250;

export const ASSET_PATHS = {
  heroVault: '/src/assets/images/hero_ward_vault_1798412056424.jpg',
  heroVaultPrism: '/src/assets/images/hero_vault_prism_1798410459477.jpg',
  passTitanium: '/src/assets/images/pass_titanium_bg_1798412056695.jpg',
  dropArtifact: '/src/assets/images/drop_season_artifact_1798412057367.jpg',
  medallion: '/src/assets/images/ward_medallion_1798412953437.jpg',
  tierProSlate: '/src/assets/images/tier_pro_slate_1798412956085.jpg',
  tierDeskEmerald: '/src/assets/images/tier_desk_emerald_1798412954331.jpg',
  securityPrism: '/src/assets/images/ward_security_prism_1798414547144.jpg',
  protocolOrbit: '/src/assets/images/campaign_protocol_orbit_1798414547590.jpg',
  liquidityMonolith: '/src/assets/images/campaign_liquidity_monolith_1798414547732.jpg',
  zkLattice: '/src/assets/images/campaign_zk_lattice_1798414548546.jpg',
  catDefiBullion: '/src/assets/images/cat_defi_bullion_1798448887437.jpg',
  catL2Monolith: '/src/assets/images/cat_l2_monolith_1798448886845.jpg',
  catGamingArtifact: '/src/assets/images/cat_gaming_artifact_1798448887484.jpg',
  catInfraLattice: '/src/assets/images/cat_infra_lattice_1798448888641.jpg',
  catNftPlinth: '/src/assets/images/cat_nft_plinth_1798448889139.jpg',
  newsletterVaultDoor: '/src/assets/images/newsletter_vault_door_1798448888898.jpg',
  networksTopoBg: '/src/assets/images/networks_topo_bg_1798448905045.jpg',
  dashboardTerminalBg: '/src/assets/images/dashboard_terminal_bg_1798448910568.jpg',
} as const;

export const DEMO_WALLET_ADDRESS = '0x71C9F4bA28E1D04A98E6C5bB7a340E9209f2A4e9';

export function isLiveContractConfigured(chainId: ChainId): boolean {
  const cfg = SUPPORTED_CHAINS[chainId];
  return (
    cfg.membershipContract !== '0x0000000000000000000000000000000000000000' &&
    cfg.distributorContract !== '0x0000000000000000000000000000000000000000'
  );
}
