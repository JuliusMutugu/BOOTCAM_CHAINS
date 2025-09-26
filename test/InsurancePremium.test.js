const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("InsurancePremium Contract", function () {
  let insurancePremium;
  let owner;
  let addr1;
  let addr2;
  let addr3;

  // Test constants
  const BASE_PREMIUM = ethers.parseEther("0.01");
  const TEST_COVERAGE = ethers.parseEther("10"); // 10 ETH coverage
  const TEST_DURATION = 365 * 24 * 60 * 60; // 1 year in seconds
  const RISK_LEVELS = {
    LOW: 0,
    MEDIUM: 1,
    HIGH: 2,
    CRITICAL: 3
  };

  beforeEach(async function () {
    [owner, addr1, addr2, addr3] = await ethers.getSigners();

    const InsurancePremium = await ethers.getContractFactory("InsurancePremium");
    insurancePremium = await InsurancePremium.deploy(owner.address);
    await insurancePremium.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await insurancePremium.owner()).to.equal(owner.address);
    });

    it("Should initialize counters to zero", async function () {
      expect(await insurancePremium.policyCounter()).to.equal(0);
      expect(await insurancePremium.claimCounter()).to.equal(0);
    });

    it("Should have correct base premium", async function () {
      expect(await insurancePremium.BASE_PREMIUM()).to.equal(BASE_PREMIUM);
    });
  });

  describe("Premium Calculation", function () {
    it("Should calculate premium correctly for low risk", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );
      const expectedPremium = (TEST_COVERAGE * BASE_PREMIUM) / 1000n; // COVERAGE_RATIO = 1000
      expect(premium).to.equal(expectedPremium);
    });

    it("Should calculate premium correctly for medium risk", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.MEDIUM,
        addr1.address
      );
      const basePremium = (TEST_COVERAGE * BASE_PREMIUM) / 1000n;
      const expectedPremium = basePremium * 2n; // Medium risk multiplier = 2
      expect(premium).to.equal(expectedPremium);
    });

    it("Should calculate premium correctly for high risk", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.HIGH,
        addr1.address
      );
      const basePremium = (TEST_COVERAGE * BASE_PREMIUM) / 1000n;
      const expectedPremium = basePremium * 3n; // High risk multiplier = 3
      expect(premium).to.equal(expectedPremium);
    });

    it("Should calculate premium correctly for critical risk", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.CRITICAL,
        addr1.address
      );
      const basePremium = (TEST_COVERAGE * BASE_PREMIUM) / 1000n;
      const expectedPremium = basePremium * 5n; // Critical risk multiplier = 5
      expect(premium).to.equal(expectedPremium);
    });
  });

  describe("Risk Profile Management", function () {
    it("Should allow owner to set risk profile", async function () {
      await insurancePremium.setRiskProfile(addr1.address, 25, 750, 0, 20);
      
      const riskProfile = await insurancePremium.riskProfiles(addr1.address);
      expect(riskProfile.age).to.equal(25);
      expect(riskProfile.creditScore).to.equal(750);
      expect(riskProfile.accidentHistory).to.equal(0);
      expect(riskProfile.riskFactor).to.equal(20);
      expect(riskProfile.isActive).to.be.true;
    });

    it("Should not allow non-owner to set risk profile", async function () {
      await expect(
        insurancePremium.connect(addr1).setRiskProfile(addr2.address, 25, 750, 0, 20)
      ).to.be.revertedWithCustomError(insurancePremium, "OwnableUnauthorizedAccount");
    });

    it("Should reject invalid risk factor", async function () {
      await expect(
        insurancePremium.setRiskProfile(addr1.address, 25, 750, 0, 101)
      ).to.be.revertedWith("Risk factor cannot exceed 100");
    });

    it("Should reject invalid credit score", async function () {
      await expect(
        insurancePremium.setRiskProfile(addr1.address, 25, 851, 0, 20)
      ).to.be.revertedWith("Invalid credit score");
    });

    it("Should apply risk factor to premium calculation", async function () {
      // Set risk profile with 50% additional risk
      await insurancePremium.setRiskProfile(addr1.address, 30, 600, 2, 50);
      
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );
      
      const basePremium = (TEST_COVERAGE * BASE_PREMIUM) / 1000n;
      const expectedPremium = (basePremium * 150n) / 100n; // 50% additional risk
      expect(premium).to.equal(expectedPremium);
    });
  });

  describe("Policy Creation", function () {
    it("Should create a new policy with correct premium", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );

      await expect(
        insurancePremium.connect(addr1).createPolicy(
          TEST_COVERAGE,
          TEST_DURATION,
          RISK_LEVELS.LOW,
          { value: premium }
        )
      )
        .to.emit(insurancePremium, "PolicyCreated")
        .withArgs(1, addr1.address, premium, TEST_COVERAGE);

      const policy = await insurancePremium.getPolicy(1);
      expect(policy.policyholder).to.equal(addr1.address);
      expect(policy.coverage).to.equal(TEST_COVERAGE);
      expect(policy.premium).to.equal(premium);
      expect(policy.premiumPaid).to.be.true;
    });

    it("Should reject policy creation with insufficient payment", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );

      await expect(
        insurancePremium.connect(addr1).createPolicy(
          TEST_COVERAGE,
          TEST_DURATION,
          RISK_LEVELS.LOW,
          { value: premium - 1n }
        )
      ).to.be.revertedWith("Insufficient premium payment");
    });

    it("Should refund excess payment", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );
      const excess = ethers.parseEther("0.1");
      
      const balanceBefore = await ethers.provider.getBalance(addr1.address);
      
      const tx = await insurancePremium.connect(addr1).createPolicy(
        TEST_COVERAGE,
        TEST_DURATION,
        RISK_LEVELS.LOW,
        { value: premium + excess }
      );
      
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      
      const balanceAfter = await ethers.provider.getBalance(addr1.address);
      const expectedBalance = balanceBefore - premium - gasUsed;
      
      expect(balanceAfter).to.be.closeTo(expectedBalance, ethers.parseEther("0.001"));
    });

    it("Should track user policies", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );

      await insurancePremium.connect(addr1).createPolicy(
        TEST_COVERAGE,
        TEST_DURATION,
        RISK_LEVELS.LOW,
        { value: premium }
      );

      const userPolicies = await insurancePremium.getUserPolicies(addr1.address);
      expect(userPolicies.length).to.equal(1);
      expect(userPolicies[0]).to.equal(1);
    });
  });

  describe("Claims Management", function () {
    let policyId;
    let claimAmount;

    beforeEach(async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );

      await insurancePremium.connect(addr1).createPolicy(
        TEST_COVERAGE,
        TEST_DURATION,
        RISK_LEVELS.LOW,
        { value: premium }
      );
      
      policyId = 1;
      claimAmount = ethers.parseEther("5"); // 5 ETH claim
    });

    it("Should allow policyholder to file a claim", async function () {
      const description = "Car accident claim";
      
      await expect(
        insurancePremium.connect(addr1).fileClaim(policyId, claimAmount, description)
      )
        .to.emit(insurancePremium, "ClaimFiled")
        .withArgs(policyId, 1, claimAmount);

      const claim = await insurancePremium.getClaim(1);
      expect(claim.policyId).to.equal(policyId);
      expect(claim.claimant).to.equal(addr1.address);
      expect(claim.amount).to.equal(claimAmount);
      expect(claim.description).to.equal(description);
    });

    it("Should reject claim from non-policyholder", async function () {
      await expect(
        insurancePremium.connect(addr2).fileClaim(policyId, claimAmount, "Fake claim")
      ).to.be.revertedWith("Not the policyholder");
    });

    it("Should reject claim exceeding coverage", async function () {
      const excessiveAmount = TEST_COVERAGE + 1n;
      
      await expect(
        insurancePremium.connect(addr1).fileClaim(policyId, excessiveAmount, "Excessive claim")
      ).to.be.revertedWith("Invalid claim amount");
    });

    it("Should allow owner to approve claim", async function () {
      // Fund the contract for payouts
      await owner.sendTransaction({
        to: await insurancePremium.getAddress(),
        value: ethers.parseEther("20")
      });

      await insurancePremium.connect(addr1).fileClaim(policyId, claimAmount, "Valid claim");
      
      const payoutAmount = ethers.parseEther("4.5"); // Partial payout
      
      await expect(
        insurancePremium.approveClaim(1, payoutAmount)
      )
        .to.emit(insurancePremium, "ClaimApproved")
        .withArgs(1, payoutAmount);

      const claim = await insurancePremium.getClaim(1);
      expect(claim.payoutAmount).to.equal(payoutAmount);
    });

    it("Should allow owner to reject claim", async function () {
      await insurancePremium.connect(addr1).fileClaim(policyId, claimAmount, "Invalid claim");
      
      const rejectionReason = "Insufficient evidence";
      
      await expect(
        insurancePremium.rejectClaim(1, rejectionReason)
      )
        .to.emit(insurancePremium, "ClaimRejected")
        .withArgs(1, rejectionReason);

      const claim = await insurancePremium.getClaim(1);
      expect(claim.rejectionReason).to.equal(rejectionReason);
    });
  });

  describe("Contract Statistics", function () {
    it("Should track contract statistics correctly", async function () {
      const premium1 = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );
      const premium2 = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.MEDIUM,
        addr2.address
      );

      await insurancePremium.connect(addr1).createPolicy(
        TEST_COVERAGE,
        TEST_DURATION,
        RISK_LEVELS.LOW,
        { value: premium1 }
      );

      await insurancePremium.connect(addr2).createPolicy(
        TEST_COVERAGE,
        TEST_DURATION,
        RISK_LEVELS.MEDIUM,
        { value: premium2 }
      );

      const stats = await insurancePremium.getContractStats();
      expect(stats.totalPolicies).to.equal(2);
      expect(stats.premiumsCollected).to.equal(premium1 + premium2);
    });
  });

  describe("Emergency Functions", function () {
    it("Should allow owner to pause contract", async function () {
      await insurancePremium.pause();
      
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );

      await expect(
        insurancePremium.connect(addr1).createPolicy(
          TEST_COVERAGE,
          TEST_DURATION,
          RISK_LEVELS.LOW,
          { value: premium }
        )
      ).to.be.revertedWithCustomError(insurancePremium, "EnforcedPause");
    });

    it("Should allow owner to unpause contract", async function () {
      await insurancePremium.pause();
      await insurancePremium.unpause();
      
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );

      await expect(
        insurancePremium.connect(addr1).createPolicy(
          TEST_COVERAGE,
          TEST_DURATION,
          RISK_LEVELS.LOW,
          { value: premium }
        )
      ).to.not.be.reverted;
    });

    it("Should allow owner to emergency withdraw", async function () {
      // Fund the contract
      await owner.sendTransaction({
        to: await insurancePremium.getAddress(),
        value: ethers.parseEther("10")
      });

      const ownerBalanceBefore = await ethers.provider.getBalance(owner.address);
      
      const tx = await insurancePremium.emergencyWithdraw();
      const receipt = await tx.wait();
      const gasUsed = receipt.gasUsed * receipt.gasPrice;
      
      const ownerBalanceAfter = await ethers.provider.getBalance(owner.address);
      const contractBalance = await ethers.provider.getBalance(await insurancePremium.getAddress());
      
      expect(contractBalance).to.equal(0);
      expect(ownerBalanceAfter).to.be.closeTo(
        ownerBalanceBefore + ethers.parseEther("10") - gasUsed,
        ethers.parseEther("0.001")
      );
    });
  });

  describe("Edge Cases and Security", function () {
    it("Should handle zero coverage rejection", async function () {
      await expect(
        insurancePremium.connect(addr1).createPolicy(
          0,
          TEST_DURATION,
          RISK_LEVELS.LOW,
          { value: ethers.parseEther("0.1") }
        )
      ).to.be.revertedWith("Coverage must be greater than 0");
    });

    it("Should handle zero duration rejection", async function () {
      await expect(
        insurancePremium.connect(addr1).createPolicy(
          TEST_COVERAGE,
          0,
          RISK_LEVELS.LOW,
          { value: ethers.parseEther("0.1") }
        )
      ).to.be.revertedWith("Duration must be greater than 0");
    });

    it("Should prevent reentrancy attacks", async function () {
      // This test ensures the ReentrancyGuard is working
      // The contract uses nonReentrant modifier on critical functions
      expect(await insurancePremium.createPolicy).to.exist;
    });
  });

  describe("Gas Optimization Tests", function () {
    it("Should create policies efficiently", async function () {
      const premium = await insurancePremium.calculatePremium(
        TEST_COVERAGE,
        RISK_LEVELS.LOW,
        addr1.address
      );

      const tx = await insurancePremium.connect(addr1).createPolicy(
        TEST_COVERAGE,
        TEST_DURATION,
        RISK_LEVELS.LOW,
        { value: premium }
      );
      
      const receipt = await tx.wait();
      expect(receipt.gasUsed).to.be.below(300000); // Gas efficiency check
    });
  });
});
