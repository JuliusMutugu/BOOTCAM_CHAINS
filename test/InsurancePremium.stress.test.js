const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Insurance Premium - Stress Tests", function () {
  let insurancePremium;
  let owner;
  let users;
  const NUM_USERS = 50;

  before(async function () {
    const signers = await ethers.getSigners();
    owner = signers[0];
    users = signers.slice(1, NUM_USERS + 1);

    const InsurancePremium = await ethers.getContractFactory("InsurancePremium");
    insurancePremium = await InsurancePremium.deploy(owner.address);
    await insurancePremium.waitForDeployment();
  });

  describe("High Volume Policy Creation", function () {
    it("Should handle creating multiple policies simultaneously", async function () {
      this.timeout(60000); // 60 seconds timeout

      const coverage = ethers.parseEther("5");
      const duration = 365 * 24 * 60 * 60; // 1 year
      const riskLevel = 0; // Low risk

      const promises = [];
      
      for (let i = 0; i < 20; i++) {
        const user = users[i];
        const premium = await insurancePremium.calculatePremium(coverage, riskLevel, user.address);
        
        promises.push(
          insurancePremium.connect(user).createPolicy(
            coverage,
            duration,
            riskLevel,
            { value: premium }
          )
        );
      }

      const results = await Promise.all(promises);
      expect(results.length).to.equal(20);

      const policyCounter = await insurancePremium.policyCounter();
      expect(policyCounter).to.equal(20);
    });

    it("Should handle massive policy creation load", async function () {
      this.timeout(120000); // 2 minutes timeout

      const coverage = ethers.parseEther("1");
      const duration = 180 * 24 * 60 * 60; // 6 months
      const riskLevel = 1; // Medium risk

      console.log("Creating 30 more policies...");
      
      for (let i = 20; i < 50; i++) {
        const user = users[i % users.length];
        const premium = await insurancePremium.calculatePremium(coverage, riskLevel, user.address);
        
        await insurancePremium.connect(user).createPolicy(
          coverage,
          duration,
          riskLevel,
          { value: premium }
        );

        if ((i - 19) % 10 === 0) {
          console.log(`Created ${i - 19} additional policies...`);
        }
      }

      const finalCounter = await insurancePremium.policyCounter();
      expect(finalCounter).to.equal(50);

      const stats = await insurancePremium.getContractStats();
      console.log("Final stats:", {
        totalPolicies: stats.totalPolicies.toString(),
        premiumsCollected: ethers.formatEther(stats.premiumsCollected),
        contractBalance: ethers.formatEther(stats.contractBalance)
      });
    });
  });

  describe("Concurrent Claims Processing", function () {
    it("Should handle multiple claims filed simultaneously", async function () {
      this.timeout(60000);

      // Fund the contract for payouts
      await owner.sendTransaction({
        to: await insurancePremium.getAddress(),
        value: ethers.parseEther("100")
      });

      const claimPromises = [];
      const claimAmount = ethers.parseEther("1");

      // File claims for first 10 policies
      for (let i = 1; i <= 10; i++) {
        const policy = await insurancePremium.getPolicy(i);
        const user = users.find(u => u.address === policy.policyholder) || users[0];
        
        claimPromises.push(
          insurancePremium.connect(user).fileClaim(i, claimAmount, `Stress test claim ${i}`)
        );
      }

      const claimResults = await Promise.all(claimPromises);
      expect(claimResults.length).to.equal(10);

      const claimCounter = await insurancePremium.claimCounter();
      expect(claimCounter).to.be.at.least(10);
    });

    it("Should process multiple claim approvals efficiently", async function () {
      this.timeout(60000);

      const payoutAmount = ethers.parseEther("0.8");
      
      // Approve first 5 claims
      for (let i = 1; i <= 5; i++) {
        await insurancePremium.approveClaim(i, payoutAmount);
      }

      // Reject next 5 claims
      for (let i = 6; i <= 10; i++) {
        await insurancePremium.rejectClaim(i, `Rejected in stress test ${i}`);
      }

      // Verify claim statuses
      for (let i = 1; i <= 5; i++) {
        const claim = await insurancePremium.getClaim(i);
        expect(claim.payoutAmount).to.equal(payoutAmount);
      }

      for (let i = 6; i <= 10; i++) {
        const claim = await insurancePremium.getClaim(i);
        expect(claim.rejectionReason).to.include("Rejected in stress test");
      }
    });
  });

  describe("Gas Efficiency Under Load", function () {
    it("Should maintain reasonable gas costs with many policies", async function () {
      const coverage = ethers.parseEther("2");
      const duration = 365 * 24 * 60 * 60;
      const riskLevel = 0;

      const user = users[0];
      const premium = await insurancePremium.calculatePremium(coverage, riskLevel, user.address);

      const tx = await insurancePremium.connect(user).createPolicy(
        coverage,
        duration,
        riskLevel,
        { value: premium }
      );

      const receipt = await tx.wait();
      console.log("Gas used for policy creation with high load:", receipt.gasUsed.toString());
      
      // Even with many existing policies, gas should remain reasonable
      expect(receipt.gasUsed).to.be.below(400000);
    });

    it("Should efficiently calculate premiums with many risk profiles", async function () {
      // Set risk profiles for many users
      for (let i = 0; i < 20; i++) {
        await insurancePremium.setRiskProfile(
          users[i].address,
          25 + (i % 40), // Age between 25-65
          600 + (i * 10), // Credit score variation
          i % 5, // Accident history 0-4
          10 + (i % 50) // Risk factor 10-60
        );
      }

      const startTime = Date.now();
      
      // Calculate premiums for all users
      const premiumPromises = [];
      for (let i = 0; i < 20; i++) {
        premiumPromises.push(
          insurancePremium.calculatePremium(
            ethers.parseEther("5"),
            0, // Low risk
            users[i].address
          )
        );
      }

      const premiums = await Promise.all(premiumPromises);
      const endTime = Date.now();

      console.log(`Calculated ${premiums.length} premiums in ${endTime - startTime}ms`);
      expect(premiums.length).to.equal(20);
      expect(endTime - startTime).to.be.below(5000); // Should complete within 5 seconds
    });
  });

  describe("Edge Case Handling", function () {
    it("Should handle maximum coverage amounts", async function () {
      const maxCoverage = ethers.parseEther("1000"); // 1000 ETH
      const duration = 365 * 24 * 60 * 60;
      const riskLevel = 3; // Critical risk

      const user = users[0];
      const premium = await insurancePremium.calculatePremium(maxCoverage, riskLevel, user.address);

      console.log("Premium for 1000 ETH coverage (critical risk):", ethers.formatEther(premium));

      await expect(
        insurancePremium.connect(user).createPolicy(
          maxCoverage,
          duration,
          riskLevel,
          { value: premium }
        )
      ).to.not.be.reverted;
    });

    it("Should handle minimum viable policies", async function () {
      const minCoverage = 1; // 1 wei
      const minDuration = 1; // 1 second
      const riskLevel = 0; // Low risk

      const user = users[1];
      const premium = await insurancePremium.calculatePremium(minCoverage, riskLevel, user.address);

      await expect(
        insurancePremium.connect(user).createPolicy(
          minCoverage,
          minDuration,
          riskLevel,
          { value: premium }
        )
      ).to.not.be.reverted;
    });

    it("Should handle extreme risk factor values", async function () {
      // Set maximum risk factor
      await insurancePremium.setRiskProfile(
        users[0].address,
        65, // Old age
        300, // Poor credit
        10, // Many accidents
        100 // Maximum risk factor
      );

      const coverage = ethers.parseEther("10");
      const premium = await insurancePremium.calculatePremium(coverage, 3, users[0].address);
      
      console.log("Premium with maximum risk factors:", ethers.formatEther(premium));
      expect(premium).to.be.above(0);
    });
  });

  describe("Contract State Consistency", function () {
    it("Should maintain consistent state after heavy operations", async function () {
      const stats = await insurancePremium.getContractStats();
      
      console.log("Final contract state:");
      console.log("Total Policies:", stats.totalPolicies.toString());
      console.log("Total Claims:", stats.totalClaims.toString());
      console.log("Premiums Collected:", ethers.formatEther(stats.premiumsCollected));
      console.log("Claims Paid:", ethers.formatEther(stats.claimsPaid));
      console.log("Contract Balance:", ethers.formatEther(stats.contractBalance));

      // Verify state consistency
      expect(stats.totalPolicies).to.be.above(0);
      expect(stats.premiumsCollected).to.be.above(0);
      expect(stats.contractBalance).to.be.above(0);
    });

    it("Should allow continued operation after stress testing", async function () {
      const coverage = ethers.parseEther("5");
      const duration = 365 * 24 * 60 * 60;
      const riskLevel = 1;

      const user = users[2];
      const premium = await insurancePremium.calculatePremium(coverage, riskLevel, user.address);

      // Should still be able to create new policies
      await expect(
        insurancePremium.connect(user).createPolicy(
          coverage,
          duration,
          riskLevel,
          { value: premium }
        )
      ).to.not.be.reverted;

      // Should still be able to calculate premiums
      const newPremium = await insurancePremium.calculatePremium(
        ethers.parseEther("7"),
        2,
        user.address
      );
      expect(newPremium).to.be.above(0);
    });
  });
});
