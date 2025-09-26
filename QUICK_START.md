# 🚀 Quick Start Commands

## Development Commands

```bash
# Install dependencies
npm install --legacy-peer-deps

# Start local blockchain
npm run node

# Deploy to local network
npm run deploy:localhost

# Run all tests
npm test

# Run stress tests
npx hardhat test test/InsurancePremium.stress.test.js

# Interact with deployed contract
npx hardhat run scripts/interact.js --network localhost
```

## Deployment Commands

```bash
# Deploy to Sepolia testnet
npm run deploy:sepolia

# Deploy to any supported network
npx hardhat run scripts/deploy-multinetwork.js --network [NETWORK_NAME]

# Supported networks:
# localhost, hardhat, mainnet, sepolia, goerli, polygon, mumbai, 
# bsc, bscTestnet, avalanche, fuji, fantom, fantomTestnet, 
# arbitrum, arbitrumGoerli, optimism, optimismGoerli
```

## Testing Commands

```bash
# Basic tests
npm test

# Stress tests
npm run test:stress

# Gas reporting
REPORT_GAS=true npm test

# Test coverage
npx hardhat coverage
```

## Verification Commands

```bash
# Verify on Etherscan (after deployment)
npx hardhat verify --network sepolia DEPLOYED_CONTRACT_ADDRESS "CONSTRUCTOR_ARGS"

# Example:
# npx hardhat verify --network sepolia 0x123... "0xYourAddress"
```

## Useful Scripts

```bash
# Compile contracts
npm run compile

# Clean artifacts
npx hardhat clean

# Get contract size
npx hardhat size-contracts

# Generate documentation
npx hardhat docgen
```
