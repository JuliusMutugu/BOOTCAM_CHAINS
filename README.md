# 🏗️ Insurance Premium Testing Framework for Blockchain Auto-Deployment

A comprehensive **Scaffold-ETH 2 inspired** testing framework for insurance premium smart contracts, designed for automated deployment across multiple blockchain platforms.

## 🎯 Overview

This framework provides a complete testing and deployment solution for insurance premium management systems on blockchain networks. It features:

- **Smart Contract**: Comprehensive insurance premium management with risk assessment
- **Multi-Network Support**: Deploy to 15+ blockchain networks
- **Extensive Testing**: Unit tests, integration tests, and stress tests
- **Auto Deployment**: Automated deployment scripts with network-specific configurations
- **Risk Management**: Sophisticated risk profiling and premium calculation
- **Claims Processing**: Complete claims filing and processing system

## 🚀 Quick Start

### Prerequisites

- Node.js (v16+ recommended)
- npm or yarn
- Git

### Installation

```bash
# Clone or use this directory
cd BOOTCAM_CHAINS

# Install dependencies
npm install --legacy-peer-deps

# Copy environment file
cp .env.example .env
# Edit .env with your configuration
```

### Local Development

```bash
# Start local blockchain
npx hardhat node

# Deploy to local network (in another terminal)
npx hardhat run scripts/deploy-local.js --network localhost

# Run tests
npx hardhat test

# Run stress tests
npx hardhat test test/InsurancePremium.stress.test.js
```

## 📋 Features

### Smart Contract Features

- ✅ **Policy Management**: Create, manage, and track insurance policies
- ✅ **Risk Assessment**: Sophisticated risk profiling with age, credit score, accident history
- ✅ **Premium Calculation**: Dynamic premium calculation based on coverage and risk
- ✅ **Claims Processing**: File, approve, and reject insurance claims
- ✅ **Multi-Risk Levels**: Support for Low, Medium, High, and Critical risk categories
- ✅ **Emergency Controls**: Pause/unpause functionality and emergency withdrawal
- ✅ **Security**: ReentrancyGuard, Ownable, and Pausable from OpenZeppelin

### Testing Framework Features

- 🧪 **Unit Tests**: Comprehensive test coverage for all contract functions
- 🏋️ **Stress Tests**: High-load testing with 50+ concurrent operations
- 📊 **Gas Optimization**: Gas usage analysis and optimization testing
- 🔍 **Edge Case Testing**: Boundary conditions and error handling
- 📈 **Performance Metrics**: Execution time and efficiency measurements

### Deployment Features

- 🌐 **Multi-Network**: Support for 15+ blockchain networks
- ⚙️ **Auto Configuration**: Network-specific deployment settings
- 📄 **Documentation Generation**: Automatic deployment documentation
- 🔗 **Frontend Integration**: Generated integration code for frontend apps
- 🛡️ **Verification**: Automatic contract verification on block explorers

## 🏗️ Architecture

### Contract Structure

```
InsurancePremium.sol
├── Policy Management
│   ├── createPolicy()
│   ├── calculatePremium()
│   └── getPolicy()
├── Risk Management  
│   ├── setRiskProfile()
│   └── Risk Level Enums
├── Claims Processing
│   ├── fileClaim()
│   ├── approveClaim()
│   └── rejectClaim()
└── Administrative
    ├── Emergency Functions
    ├── Pause/Unpause
    └── Statistics
```

### Testing Structure

```
test/
├── InsurancePremium.test.js      # Core functionality tests
└── InsurancePremium.stress.test.js # High-load stress tests
```

### Deployment Structure

```
scripts/
├── deploy.js                # Universal deployment script
├── deploy-local.js         # Local development setup
└── deploy-multinetwork.js  # Multi-network deployment
```

## 🌐 Supported Networks

### Mainnets
- Ethereum Mainnet
- Polygon (Matic)
- Binance Smart Chain
- Avalanche C-Chain
- Fantom Opera
- Arbitrum One
- Optimism

### Testnets
- Ethereum Sepolia
- Ethereum Goerli
- Polygon Mumbai
- BSC Testnet
- Avalanche Fuji
- Fantom Testnet
- Arbitrum Goerli
- Optimism Goerli

### Local Networks
- Hardhat Network
- Local Blockchain

## 📊 Smart Contract API

### Core Functions

#### Policy Management

```solidity
// Create new insurance policy
function createPolicy(
    uint256 _coverage,      // Coverage amount in wei
    uint256 _duration,      // Policy duration in seconds
    RiskLevel _riskLevel    // 0=Low, 1=Medium, 2=High, 3=Critical
) external payable returns (uint256 policyId)

// Calculate premium for given parameters
function calculatePremium(
    uint256 _coverage,
    RiskLevel _riskLevel,
    address _user
) public view returns (uint256 premium)
```

#### Risk Management

```solidity
// Set risk profile for user
function setRiskProfile(
    address _user,
    uint256 _age,
    uint256 _creditScore,
    uint256 _accidentHistory,
    uint256 _riskFactor
) external onlyOwner
```

#### Claims Processing

```solidity
// File insurance claim
function fileClaim(
    uint256 _policyId,
    uint256 _amount,
    string calldata _description
) external returns (uint256 claimId)

// Approve claim (owner only)
function approveClaim(
    uint256 _claimId,
    uint256 _payoutAmount
) external onlyOwner

// Reject claim (owner only)
function rejectClaim(
    uint256 _claimId,
    string calldata _reason
) external onlyOwner
```

## 🧪 Testing

### Run All Tests

```bash
# Basic test suite
npx hardhat test

# Stress tests
npx hardhat test test/InsurancePremium.stress.test.js

# Test with gas reporting
REPORT_GAS=true npx hardhat test

# Test on specific network
npx hardhat test --network sepolia
```

### Test Categories

1. **Deployment Tests**: Contract initialization and setup
2. **Premium Calculation**: Mathematical accuracy of premium calculations
3. **Risk Profile Management**: User risk assessment functionality
4. **Policy Creation**: Policy lifecycle management
5. **Claims Management**: End-to-end claims processing
6. **Security Tests**: Access control and reentrancy protection
7. **Stress Tests**: High-load and concurrent operation testing

### Sample Test Results

```
InsurancePremium Contract
  ✓ Deployment (45ms)
  ✓ Premium Calculation (38ms)
  ✓ Risk Profile Management (67ms)
  ✓ Policy Creation (89ms)
  ✓ Claims Management (156ms)
  ✓ Contract Statistics (34ms)
  ✓ Emergency Functions (78ms)
  ✓ Edge Cases and Security (123ms)
  ✓ Gas Optimization Tests (67ms)

Stress Tests
  ✓ High Volume Policy Creation (2340ms)
  ✓ Concurrent Claims Processing (1890ms)
  ✓ Gas Efficiency Under Load (345ms)
```

## 🚀 Deployment Guide

### 1. Environment Setup

Create `.env` file with your configuration:

```bash
# Copy example file
cp .env.example .env

# Edit with your values
PRIVATE_KEY=your_private_key_here
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_PROJECT_ID
ETHERSCAN_API_KEY=your_etherscan_api_key_here
```

### 2. Deploy to Local Network

```bash
# Terminal 1: Start local blockchain
npx hardhat node

# Terminal 2: Deploy contract
npx hardhat run scripts/deploy-local.js --network localhost
```

### 3. Deploy to Testnet

```bash
# Deploy to Sepolia
npx hardhat run scripts/deploy-multinetwork.js --network sepolia

# Deploy to Polygon Mumbai
npx hardhat run scripts/deploy-multinetwork.js --network mumbai
```

### 4. Deploy to Mainnet

```bash
# Deploy to Ethereum Mainnet
npx hardhat run scripts/deploy-multinetwork.js --network mainnet

# Deploy to Polygon Mainnet
npx hardhat run scripts/deploy-multinetwork.js --network polygon
```

## 📱 Frontend Integration

The deployment scripts generate frontend integration code:

```javascript
// Generated integration example
import { InsurancePremiumService } from './deployments/sepolia_frontend_integration.js';

const provider = new ethers.BrowserProvider(window.ethereum);
const signer = await provider.getSigner();
const insuranceService = new InsurancePremiumService(provider, signer);

// Calculate premium
const premium = await insuranceService.calculatePremium(
  ethers.parseEther("10"), // 10 ETH coverage
  0, // Low risk
  userAddress
);

// Create policy
const tx = await insuranceService.createPolicy(
  ethers.parseEther("10"),
  365 * 24 * 60 * 60, // 1 year
  0, // Low risk
  premium
);
```

## 📊 Gas Usage Analysis

| Function | Gas Usage | Optimization |
|----------|-----------|--------------|
| `createPolicy()` | ~280,000 | ✅ Optimized |
| `fileClaim()` | ~180,000 | ✅ Optimized |
| `calculatePremium()` | ~25,000 | ✅ Optimized |
| `approveClaim()` | ~220,000 | ✅ Optimized |

## 🛡️ Security Features

- **ReentrancyGuard**: Protection against reentrancy attacks
- **Ownable**: Access control for administrative functions
- **Pausable**: Emergency pause functionality
- **Input Validation**: Comprehensive parameter validation
- **State Consistency**: Atomic state updates
- **Gas Optimization**: Efficient storage patterns

## 🔧 Configuration

### Network Configuration

Each network can be configured in `hardhat.config.js`:

```javascript
networks: {
  sepolia: {
    url: process.env.SEPOLIA_RPC_URL,
    accounts: [process.env.PRIVATE_KEY],
    chainId: 11155111,
    gas: "auto",
    gasPrice: "auto",
  }
}
```

### Contract Parameters

Key contract parameters can be customized:

```solidity
uint256 public constant BASE_PREMIUM = 0.01 ether;
uint256 public constant RISK_MULTIPLIER = 100;
uint256 public constant COVERAGE_RATIO = 1000;
```

## 📈 Monitoring & Analytics

### Contract Statistics

```solidity
function getContractStats() external view returns (
    uint256 totalPolicies,
    uint256 totalClaims,
    uint256 premiumsCollected,
    uint256 claimsPaid,
    uint256 contractBalance
)
```

### Events for Monitoring

- `PolicyCreated`: New policy creation
- `PremiumPaid`: Premium payments
- `ClaimFiled`: New claims filed
- `ClaimApproved`: Approved payouts
- `ClaimRejected`: Rejected claims

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙋‍♂️ Support

For support and questions:
- Create an issue in the repository
- Review the test files for usage examples
- Check the deployment logs for troubleshooting

## 🗺️ Roadmap

- [ ] Integration with Chainlink Oracles for real-world data
- [ ] Multi-signature support for large claims
- [ ] Automated premium adjustments based on market conditions
- [ ] Integration with DeFi protocols for yield generation
- [ ] Mobile app integration
- [ ] Advanced analytics dashboard

---

**Ready to deploy insurance premium contracts to any blockchain platform! 🚀**
