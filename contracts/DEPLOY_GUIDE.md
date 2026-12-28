# Deploying WARD Contracts on Base (via Remix)

Use a **fresh Ethereum (`0x...`) wallet** funded with a small amount of **Base ETH** for gas (~$1–$3). Never share your seed phrase or private key.

## 1. Deploy `WardToken.sol`
- Open [remix.ethereum.org](https://remix.ethereum.org), paste `contracts/WardToken.sol`.
- Compile with Solidity `0.8.24`.
- Deploy using **Injected Provider (MetaMask / Trust Wallet)** on **Base Mainnet**.
- Constructor argument:
  - `initialTreasury`: your public `0x...` Ethereum/Base treasury address.
- Save the deployed **`WARD` token contract address**.

## 2. Deploy `WardSettlement.sol`
- Paste `contracts/WardSettlement.sol`, compile with `0.8.24`.
- Constructor arguments on **Base Mainnet**:
  - `_treasury`: your public `0x...` treasury address
  - `_usdc`: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`
  - `_usdt`: `0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2`
  - `_proEthWei`: e.g. `92000000000000000` (≈ 0.092 ETH)
  - `_foundingEthWei`: e.g. `153500000000000000` (≈ 0.1535 ETH)
  - `_deskEthWei`: e.g. `461200000000000000` (≈ 0.4612 ETH)
- Save the deployed **`WardSettlement` contract address**.

## 3. Deploy `WardDistributor.sol`
- Paste `contracts/WardDistributor.sol`, compile with `0.8.24`.
- Constructor arguments:
  - `_wardToken`: deployed `WardToken` address from step 1
  - `_initialRoot`: Merkle root for your Season 01 eligible wallet list (or `0x0000...0000` initially until ready)
- Fund `WardDistributor` by transferring the Season 01 `WARD` allocation from your treasury wallet.

## 4. Plug Public Addresses into `src/config/contracts.ts`
Paste only the public `0x...` addresses:
- `treasuryAddress`
- `membershipContract` (`WardSettlement`)
- `distributorContract` (`WardDistributor`)
