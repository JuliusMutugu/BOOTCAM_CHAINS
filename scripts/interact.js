const { ethers } = require("hardhat");

/**
 * Interactive Insurance Premium Contract Utility
 * This script provides easy interaction with deployed contracts
 */

class InsurancePremiumInteractor {
  constructor(contractAddress, signerAddress) {
    this.contractAddress = contractAddress;
    this.signerAddress = signerAddress;
    this.contract = null;
  }

  async initialize() {
    const InsurancePremium = await ethers.getContractFactory("InsurancePremium");
    this.contract = InsurancePremium.attach(this.contractAddress);
    console.log("📋 Connected to contract at:", this.contractAddress);
  }

  async getContractInfo() {
    if (!this.contract) throw new Error("Contract not initialized");

    console.log("\n📊 Contract Information:");
    console.log("========================");
    
    const owner = await this.contract.owner();
    const basePremium = await this.contract.BASE_PREMIUM();
    const coverageRatio = await this.contract.COVERAGE_RATIO();
    
    console.log("Owner:", owner);
    console.log("Base Premium:", ethers.formatEther(basePremium), "ETH");
    console.log("Coverage Ratio:", coverageRatio.toString());
    
    const stats = await this.contract.getContractStats();
    console.log("\n📈 Statistics:");
    console.log("Total Policies:", stats.totalPolicies.toString());
    console.log("Total Claims:", stats.totalClaims.toString());
    console.log("Premiums Collected:", ethers.formatEther(stats.premiumsCollected), "ETH");
    console.log("Claims Paid:", ethers.formatEther(stats.claimsPaid), "ETH");
    console.log("Contract Balance:", ethers.formatEther(stats.contractBalance), "ETH");
  }

  async calculatePremiumExample() {
    if (!this.contract) throw new Error("Contract not initialized");

    console.log("\n💰 Premium Calculation Examples:");
    console.log("=================================");

    const coverageAmounts = [
      ethers.parseEther("5"),
      ethers.parseEther("10"),
      ethers.parseEther("25"),
      ethers.parseEther("50")
    ];

    const riskLevels = [
      { level: 0, name: "Low" },
      { level: 1, name: "Medium" }, 
      { level: 2, name: "High" },
      { level: 3, name: "Critical" }
    ];

    for (const coverage of coverageAmounts) {
      console.log(`\nCoverage: ${ethers.formatEther(coverage)} ETH`);
      
      for (const risk of riskLevels) {
        const premium = await this.contract.calculatePremium(
          coverage,
          risk.level,
          this.signerAddress
        );
        
        console.log(`  ${risk.name} Risk: ${ethers.formatEther(premium)} ETH`);
      }
    }
  }

  async createSamplePolicy() {
    if (!this.contract) throw new Error("Contract not initialized");

    console.log("\n📄 Creating Sample Policy:");
    console.log("===========================");

    const coverage = ethers.parseEther("10"); // 10 ETH coverage
    const duration = 365 * 24 * 60 * 60; // 1 year
    const riskLevel = 0; // Low risk

    const premium = await this.contract.calculatePremium(
      coverage,
      riskLevel,
      this.signerAddress
    );

    console.log("Coverage:", ethers.formatEther(coverage), "ETH");
    console.log("Duration:", duration / (24 * 60 * 60), "days");
    console.log("Risk Level: Low");
    console.log("Premium:", ethers.formatEther(premium), "ETH");

    try {
      const [signer] = await ethers.getSigners();
      const tx = await this.contract.connect(signer).createPolicy(
        coverage,
        duration,
        riskLevel,
        { value: premium }
      );

      console.log("\nTransaction hash:", tx.hash);
      console.log("Waiting for confirmation...");

      const receipt = await tx.wait();
      console.log("✅ Policy created successfully!");
      console.log("Block number:", receipt.blockNumber);
      console.log("Gas used:", receipt.gasUsed.toString());

      const policyCounter = await this.contract.policyCounter();
      console.log("Policy ID:", policyCounter.toString());

      return policyCounter;
    } catch (error) {
      console.error("❌ Failed to create policy:", error.message);
      throw error;
    }
  }

  async fileSampleClaim(policyId) {
    if (!this.contract) throw new Error("Contract not initialized");

    console.log("\n🔍 Filing Sample Claim:");
    console.log("========================");

    const claimAmount = ethers.parseEther("3"); // 3 ETH claim
    const description = "Sample insurance claim for testing";

    console.log("Policy ID:", policyId);
    console.log("Claim Amount:", ethers.formatEther(claimAmount), "ETH");
    console.log("Description:", description);

    try {
      const [signer] = await ethers.getSigners();
      const tx = await this.contract.connect(signer).fileClaim(
        policyId,
        claimAmount,
        description
      );

      console.log("\nTransaction hash:", tx.hash);
      console.log("Waiting for confirmation...");

      const receipt = await tx.wait();
      console.log("✅ Claim filed successfully!");
      console.log("Block number:", receipt.blockNumber);
      console.log("Gas used:", receipt.gasUsed.toString());

      const claimCounter = await this.contract.claimCounter();
      console.log("Claim ID:", claimCounter.toString());

      return claimCounter;
    } catch (error) {
      console.error("❌ Failed to file claim:", error.message);
      throw error;
    }
  }

  async getUserPolicies(userAddress) {
    if (!this.contract) throw new Error("Contract not initialized");

    console.log("\n👤 User Policies:");
    console.log("==================");
    console.log("User:", userAddress);

    const policyIds = await this.contract.getUserPolicies(userAddress);
    console.log("Number of policies:", policyIds.length);

    for (let i = 0; i < policyIds.length; i++) {
      const policyId = policyIds[i];
      const policy = await this.contract.getPolicy(policyId);
      
      console.log(`\nPolicy ${policyId}:`);
      console.log("  Coverage:", ethers.formatEther(policy.coverage), "ETH");
      console.log("  Premium:", ethers.formatEther(policy.premium), "ETH");
      console.log("  Status:", policy.status);
      console.log("  Risk Level:", policy.riskLevel);
      console.log("  Premium Paid:", policy.premiumPaid);
      
      const startDate = new Date(Number(policy.startTime) * 1000);
      const endDate = new Date(Number(policy.endTime) * 1000);
      console.log("  Start Date:", startDate.toLocaleDateString());
      console.log("  End Date:", endDate.toLocaleDateString());
    }
  }
}

async function main() {
  console.log("🏗️ Insurance Premium Contract Interactor");
  console.log("=========================================\n");

  // You can modify this to use a deployed contract address
  const contractAddress = process.env.CONTRACT_ADDRESS || "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const [signer] = await ethers.getSigners();
  const signerAddress = await signer.getAddress();

  console.log("Using contract address:", contractAddress);
  console.log("Using signer:", signerAddress);

  try {
    const interactor = new InsurancePremiumInteractor(contractAddress, signerAddress);
    await interactor.initialize();

    // Display contract information
    await interactor.getContractInfo();

    // Show premium calculation examples
    await interactor.calculatePremiumExample();

    // Create a sample policy (uncomment if you want to create one)
    // const policyId = await interactor.createSamplePolicy();

    // File a sample claim (uncomment and provide policy ID)
    // const claimId = await interactor.fileSampleClaim(1);

    // Show user policies
    await interactor.getUserPolicies(signerAddress);

    console.log("\n🎉 Interaction completed successfully!");

  } catch (error) {
    console.error("\n❌ Error during interaction:", error.message);
    
    if (error.message.includes("call revert exception")) {
      console.log("\n💡 This might mean:");
      console.log("- Contract not deployed at the specified address");
      console.log("- Wrong network selected");
      console.log("- Contract not properly initialized");
    }
  }
}

// Allow the script to be run directly or imported
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("Critical error:", error);
      process.exit(1);
    });
}

module.exports = { InsurancePremiumInteractor };
