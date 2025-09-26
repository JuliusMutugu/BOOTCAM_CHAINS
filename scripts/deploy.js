const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("🚀 Starting Insurance Premium Contract Deployment...\n");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  const deployerAddress = await deployer.getAddress();
  const deployerBalance = await ethers.provider.getBalance(deployerAddress);
  
  console.log("📋 Deployment Information:");
  console.log("Deploying contracts with account:", deployerAddress);
  console.log("Account balance:", ethers.formatEther(deployerBalance), "ETH");
  console.log("Network:", network.name);
  console.log("Block number:", await ethers.provider.getBlockNumber());
  console.log("Gas price:", ethers.formatUnits(await ethers.provider.getFeeData().gasPrice || 0, "gwei"), "gwei\n");

  // Deploy the InsurancePremium contract
  console.log("📦 Deploying InsurancePremium contract...");
  
  const InsurancePremium = await ethers.getContractFactory("InsurancePremium");
  
  // Estimate deployment gas
  const deploymentData = InsurancePremium.interface.encodeDeploy([deployerAddress]);
  const estimatedGas = await ethers.provider.estimateGas({
    data: InsurancePremium.bytecode + deploymentData.slice(2)
  });
  
  console.log("Estimated deployment gas:", estimatedGas.toString());
  
  const insurancePremium = await InsurancePremium.deploy(deployerAddress);
  await insurancePremium.waitForDeployment();
  
  const contractAddress = await insurancePremium.getAddress();
  
  console.log("✅ InsurancePremium deployed to:", contractAddress);

  // Verify deployment
  console.log("\n🔍 Verifying deployment...");
  
  const owner = await insurancePremium.owner();
  const basePremium = await insurancePremium.BASE_PREMIUM();
  const coverageRatio = await insurancePremium.COVERAGE_RATIO();
  
  console.log("Contract owner:", owner);
  console.log("Base premium:", ethers.formatEther(basePremium), "ETH");
  console.log("Coverage ratio:", coverageRatio.toString());

  // Test basic functionality
  console.log("\n🧪 Testing basic functionality...");
  
  const testCoverage = ethers.parseEther("10"); // 10 ETH coverage
  const testRiskLevel = 0; // Low risk
  const calculatedPremium = await insurancePremium.calculatePremium(
    testCoverage,
    testRiskLevel,
    deployerAddress
  );
  
  console.log("Test premium calculation for 10 ETH coverage (low risk):", ethers.formatEther(calculatedPremium), "ETH");

  // Set up initial risk profiles for testing
  console.log("\n👥 Setting up test risk profiles...");
  
  const testProfiles = [
    {
      address: deployerAddress,
      age: 30,
      creditScore: 750,
      accidentHistory: 0,
      riskFactor: 10,
      description: "Low risk profile"
    }
  ];

  for (const profile of testProfiles) {
    const tx = await insurancePremium.setRiskProfile(
      profile.address,
      profile.age,
      profile.creditScore,
      profile.accidentHistory,
      profile.riskFactor
    );
    await tx.wait();
    console.log(`Set ${profile.description} for ${profile.address}`);
  }

  // Save deployment information
  const deploymentInfo = {
    network: network.name,
    contractName: "InsurancePremium",
    contractAddress: contractAddress,
    deployer: deployerAddress,
    deploymentTime: new Date().toISOString(),
    blockNumber: await ethers.provider.getBlockNumber(),
    gasUsed: estimatedGas.toString(),
    basePremium: ethers.formatEther(basePremium),
    coverageRatio: coverageRatio.toString(),
    testProfiles: testProfiles,
    abi: InsurancePremium.interface.formatJson()
  };

  // Create deployments directory if it doesn't exist
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  // Save deployment info to JSON file
  const deploymentFile = path.join(deploymentsDir, `${network.name}_deployment.json`);
  fs.writeFileSync(deploymentFile, JSON.stringify(deploymentInfo, null, 2));
  
  console.log(`\n📄 Deployment information saved to: ${deploymentFile}`);

  // Generate frontend integration code
  const frontendIntegration = `
// Insurance Premium Contract Integration
// Network: ${network.name}
// Contract Address: ${contractAddress}

import { ethers } from 'ethers';

const contractAddress = "${contractAddress}";
const contractABI = ${InsurancePremium.interface.formatJson()};

export class InsurancePremiumService {
  constructor(provider, signer) {
    this.provider = provider;
    this.signer = signer;
    this.contract = new ethers.Contract(contractAddress, contractABI, signer);
  }

  // Calculate premium for given parameters
  async calculatePremium(coverage, riskLevel, userAddress) {
    return await this.contract.calculatePremium(coverage, riskLevel, userAddress);
  }

  // Create a new insurance policy
  async createPolicy(coverage, duration, riskLevel, premiumValue) {
    const tx = await this.contract.createPolicy(coverage, duration, riskLevel, {
      value: premiumValue
    });
    return await tx.wait();
  }

  // File an insurance claim
  async fileClaim(policyId, amount, description) {
    const tx = await this.contract.fileClaim(policyId, amount, description);
    return await tx.wait();
  }

  // Get policy details
  async getPolicy(policyId) {
    return await this.contract.getPolicy(policyId);
  }

  // Get user's policies
  async getUserPolicies(userAddress) {
    return await this.contract.getUserPolicies(userAddress);
  }

  // Get contract statistics
  async getContractStats() {
    return await this.contract.getContractStats();
  }
}

// Usage example:
// const provider = new ethers.BrowserProvider(window.ethereum);
// const signer = await provider.getSigner();
// const insuranceService = new InsurancePremiumService(provider, signer);
`;

  const frontendFile = path.join(deploymentsDir, `${network.name}_frontend_integration.js`);
  fs.writeFileSync(frontendFile, frontendIntegration);
  
  console.log(`📱 Frontend integration code saved to: ${frontendFile}`);

  console.log("\n🎉 Deployment completed successfully!");
  console.log("\n📋 Summary:");
  console.log("Contract Address:", contractAddress);
  console.log("Network:", network.name);
  console.log("Deployer:", deployerAddress);
  console.log("Deployment Files:");
  console.log("  - Configuration:", deploymentFile);
  console.log("  - Frontend Integration:", frontendFile);
  
  console.log("\n🔗 Next steps:");
  console.log("1. Verify the contract on block explorer (if applicable)");
  console.log("2. Test the contract functionality using the test suite");
  console.log("3. Set up frontend integration using the generated code");
  console.log("4. Configure monitoring and alerts");

  return {
    contractAddress,
    deploymentInfo,
    frontendIntegration
  };
}

// Execute deployment
main()
  .then((result) => {
    console.log("\n✅ Deployment script completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:");
    console.error(error);
    process.exit(1);
  });
