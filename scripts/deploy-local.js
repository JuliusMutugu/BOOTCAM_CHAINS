const { ethers } = require("hardhat");

async function main() {
  console.log("🏗️  Deploying to Local Hardhat Network...\n");

  const [deployer, user1, user2, user3] = await ethers.getSigners();
  
  console.log("📋 Local Network Setup:");
  console.log("Deployer:", await deployer.getAddress());
  console.log("Test User 1:", await user1.getAddress());
  console.log("Test User 2:", await user2.getAddress());
  console.log("Test User 3:", await user3.getAddress());

  // Deploy contract
  const InsurancePremium = await ethers.getContractFactory("InsurancePremium");
  const insurancePremium = await InsurancePremium.deploy(deployer.address);
  await insurancePremium.waitForDeployment();

  const contractAddress = await insurancePremium.getAddress();
  console.log("\n✅ InsurancePremium deployed to:", contractAddress);

  // Setup test environment with realistic data
  console.log("\n🧪 Setting up test environment...");

  // Set up diverse risk profiles
  const riskProfiles = [
    { user: user1, age: 25, credit: 800, accidents: 0, risk: 5, desc: "Young, excellent credit" },
    { user: user2, age: 45, credit: 650, accidents: 2, risk: 35, desc: "Middle-aged, fair credit" },
    { user: user3, age: 60, credit: 580, accidents: 4, risk: 70, desc: "Senior, poor credit" }
  ];

  for (const profile of riskProfiles) {
    await insurancePremium.setRiskProfile(
      await profile.user.getAddress(),
      profile.age,
      profile.credit,
      profile.accidents,
      profile.risk
    );
    console.log(`Set profile for ${profile.desc}: ${await profile.user.getAddress()}`);
  }

  // Create sample policies with different parameters
  console.log("\n📄 Creating sample policies...");

    const policies = [
    { 
      user: user1, 
      coverage: ethers.parseEther("5"), 
      duration: 365 * 24 * 60 * 60, 
      risk: 0,
      desc: "High coverage, low risk"
    },
    { 
      user: user2, 
      coverage: ethers.parseEther("3"), 
      duration: 180 * 24 * 60 * 60, 
      risk: 1,
      desc: "Medium coverage, medium risk"
    },
    { 
      user: user3, 
      coverage: ethers.parseEther("1"), 
      duration: 90 * 24 * 60 * 60, 
      risk: 2,
      desc: "Low coverage, high risk"
    }
  ];  for (let i = 0; i < policies.length; i++) {
    const policy = policies[i];
    const premium = await insurancePremium.calculatePremium(
      policy.coverage,
      policy.risk,
      await policy.user.getAddress()
    );

    const tx = await insurancePremium.connect(policy.user).createPolicy(
      policy.coverage,
      policy.duration,
      policy.risk,
      { value: premium }
    );

    await tx.wait();
    console.log(`Created policy ${i + 1} - ${policy.desc}: ${ethers.formatEther(premium)} ETH premium`);
  }

  // Fund contract for claim payouts
  await deployer.sendTransaction({
    to: contractAddress,
    value: ethers.parseEther("50")
  });

  // File sample claims
  console.log("\n🔍 Filing sample claims...");

  const claims = [
    { policyId: 1, amount: ethers.parseEther("2"), desc: "Fender bender" },
    { policyId: 2, amount: ethers.parseEther("1.5"), desc: "Minor theft" },
    { policyId: 3, amount: ethers.parseEther("0.5"), desc: "Vandalism" }
  ];

  for (let i = 0; i < claims.length; i++) {
    const claim = claims[i];
    const policy = await insurancePremium.getPolicy(claim.policyId);
    const claimant = riskProfiles[i].user;

    const tx = await insurancePremium.connect(claimant).fileClaim(
      claim.policyId,
      claim.amount,
      claim.desc
    );

    await tx.wait();
    console.log(`Filed claim ${i + 1}: ${ethers.formatEther(claim.amount)} ETH for "${claim.desc}"`);
  }

  // Process some claims
  console.log("\n⚖️  Processing claims...");
  
  // Approve first claim
  await insurancePremium.approveClaim(1, ethers.parseEther("1.8"));
  console.log("Approved claim 1 with payout: 1.8 ETH");

  // Reject second claim
  await insurancePremium.rejectClaim(2, "Insufficient documentation provided");
  console.log("Rejected claim 2: Insufficient documentation");

  // Leave third claim pending for testing

  // Display final statistics
  console.log("\n📊 Final Statistics:");
  const stats = await insurancePremium.getContractStats();
  console.log("Total Policies:", stats.totalPolicies.toString());
  console.log("Total Claims:", stats.totalClaims.toString());
  console.log("Premiums Collected:", ethers.formatEther(stats.premiumsCollected), "ETH");
  console.log("Claims Paid:", ethers.formatEther(stats.claimsPaid), "ETH");
  console.log("Contract Balance:", ethers.formatEther(stats.contractBalance), "ETH");

  // Generate testing guide
  console.log("\n📖 Testing Guide:");
  console.log("==================");
  console.log("Contract Address:", contractAddress);
  console.log("Owner Address:", await deployer.getAddress());
  console.log("\nTest Accounts:");
  console.log("User 1 (Low Risk):", await user1.getAddress());
  console.log("User 2 (Medium Risk):", await user2.getAddress());
  console.log("User 3 (High Risk):", await user3.getAddress());
  
  console.log("\nSample Commands:");
  console.log("1. Calculate Premium:");
  console.log(`   await contract.calculatePremium(ethers.parseEther("10"), 0, "${await user1.getAddress()}")`);
  console.log("\n2. Create Policy:");
  console.log(`   await contract.connect(user1).createPolicy(ethers.parseEther("10"), 31536000, 0, {value: premium})`);
  console.log("\n3. File Claim:");
  console.log(`   await contract.connect(user1).fileClaim(1, ethers.parseEther("5"), "Test claim")`);
  console.log("\n4. Check Policy:");
  console.log(`   await contract.getPolicy(1)`);

  console.log("\n🎉 Local deployment and setup complete!");
  console.log("Ready for testing and development!");

  return {
    contractAddress,
    deployer: await deployer.getAddress(),
    testUsers: [
      await user1.getAddress(),
      await user2.getAddress(),
      await user3.getAddress()
    ]
  };
}

main()
  .then(() => {
    console.log("\n✅ Local deployment completed successfully");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Deployment failed:", error);
    process.exit(1);
  });
