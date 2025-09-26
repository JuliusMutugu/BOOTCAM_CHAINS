// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/Pausable.sol";

/**
 * @title InsurancePremium
 * @dev A comprehensive insurance premium management system for testing auto deployment
 */
contract InsurancePremium is ReentrancyGuard, Ownable, Pausable {
    
    // Events
    event PolicyCreated(uint256 indexed policyId, address indexed policyholder, uint256 premium, uint256 coverage);
    event PremiumPaid(uint256 indexed policyId, address indexed policyholder, uint256 amount);
    event ClaimFiled(uint256 indexed policyId, uint256 indexed claimId, uint256 amount);
    event ClaimApproved(uint256 indexed claimId, uint256 payoutAmount);
    event ClaimRejected(uint256 indexed claimId, string reason);
    event RiskFactorUpdated(address indexed user, uint256 newRiskFactor);

    // Enums
    enum PolicyStatus { Active, Expired, Cancelled, Claimed }
    enum ClaimStatus { Pending, Approved, Rejected }
    enum RiskLevel { Low, Medium, High, Critical }

    // Structs
    struct Policy {
        address policyholder;
        uint256 premium;
        uint256 coverage;
        uint256 startTime;
        uint256 endTime;
        PolicyStatus status;
        RiskLevel riskLevel;
        bool premiumPaid;
    }

    struct Claim {
        uint256 policyId;
        address claimant;
        uint256 amount;
        string description;
        ClaimStatus status;
        uint256 timestamp;
        uint256 payoutAmount;
        string rejectionReason;
    }

    struct RiskProfile {
        uint256 age;
        uint256 creditScore;
        uint256 accidentHistory;
        uint256 riskFactor; // 1-100, where 100 is highest risk
        bool isActive;
    }

    // State Variables
    mapping(uint256 => Policy) public policies;
    mapping(uint256 => Claim) public claims;
    mapping(address => RiskProfile) public riskProfiles;
    mapping(address => uint256[]) public userPolicies;
    
    uint256 public policyCounter;
    uint256 public claimCounter;
    uint256 public totalPremiumsCollected;
    uint256 public totalClaimsPaid;
    
    // Premium calculation constants
    uint256 public constant BASE_RATE = 100; // 1% base rate (100/10000)
    uint256 public constant RATE_DENOMINATOR = 10000; // For percentage calculations
    uint256 public constant RISK_MULTIPLIER = 100;

    // Modifiers
    modifier validPolicy(uint256 _policyId) {
        require(_policyId > 0 && _policyId <= policyCounter, "Invalid policy ID");
        _;
    }

    modifier onlyPolicyholder(uint256 _policyId) {
        require(policies[_policyId].policyholder == msg.sender, "Not the policyholder");
        _;
    }

    constructor(address initialOwner) {
        _transferOwnership(initialOwner);
        policyCounter = 0;
        claimCounter = 0;
    }

    /**
     * @dev Create a new insurance policy
     */
    function createPolicy(
        uint256 _coverage,
        uint256 _duration,
        RiskLevel _riskLevel
    ) external payable whenNotPaused nonReentrant returns (uint256) {
        require(_coverage > 0, "Coverage must be greater than 0");
        require(_duration > 0, "Duration must be greater than 0");
        
        // Calculate premium based on coverage, risk level, and user profile
        uint256 premium = calculatePremium(_coverage, _riskLevel, msg.sender);
        require(msg.value >= premium, "Insufficient premium payment");

        policyCounter++;
        
        policies[policyCounter] = Policy({
            policyholder: msg.sender,
            premium: premium,
            coverage: _coverage,
            startTime: block.timestamp,
            endTime: block.timestamp + _duration,
            status: PolicyStatus.Active,
            riskLevel: _riskLevel,
            premiumPaid: true
        });

        userPolicies[msg.sender].push(policyCounter);
        totalPremiumsCollected += premium;

        // Refund excess payment
        if (msg.value > premium) {
            payable(msg.sender).transfer(msg.value - premium);
        }

        emit PolicyCreated(policyCounter, msg.sender, premium, _coverage);
        emit PremiumPaid(policyCounter, msg.sender, premium);

        return policyCounter;
    }

    /**
     * @dev Calculate premium based on coverage, risk level, and user profile
     */
    function calculatePremium(
        uint256 _coverage,
        RiskLevel _riskLevel,
        address _user
    ) public view returns (uint256) {
        // Calculate premium as percentage of coverage: coverage * (rate / denominator)
        // Example: 5 ETH * (100 / 10000) = 5 ETH * 0.01 = 0.05 ETH premium
        uint256 basePremium = (_coverage * BASE_RATE) / RATE_DENOMINATOR;
        
        // Risk level multiplier
        uint256 riskMultiplier = 1;
        if (_riskLevel == RiskLevel.Medium) riskMultiplier = 2;
        else if (_riskLevel == RiskLevel.High) riskMultiplier = 3;
        else if (_riskLevel == RiskLevel.Critical) riskMultiplier = 5;

        uint256 premium = basePremium * riskMultiplier;

        // Apply user-specific risk factor if profile exists
        if (riskProfiles[_user].isActive) {
            uint256 userRiskFactor = riskProfiles[_user].riskFactor;
            premium = (premium * (RISK_MULTIPLIER + userRiskFactor)) / RISK_MULTIPLIER;
        }

        return premium;
    }

    /**
     * @dev Set risk profile for a user
     */
    function setRiskProfile(
        address _user,
        uint256 _age,
        uint256 _creditScore,
        uint256 _accidentHistory,
        uint256 _riskFactor
    ) external onlyOwner {
        require(_riskFactor <= 100, "Risk factor cannot exceed 100");
        require(_creditScore <= 850, "Invalid credit score");
        
        riskProfiles[_user] = RiskProfile({
            age: _age,
            creditScore: _creditScore,
            accidentHistory: _accidentHistory,
            riskFactor: _riskFactor,
            isActive: true
        });

        emit RiskFactorUpdated(_user, _riskFactor);
    }

    /**
     * @dev File an insurance claim
     */
    function fileClaim(
        uint256 _policyId,
        uint256 _amount,
        string calldata _description
    ) external validPolicy(_policyId) onlyPolicyholder(_policyId) whenNotPaused returns (uint256) {
        Policy storage policy = policies[_policyId];
        require(policy.status == PolicyStatus.Active, "Policy is not active");
        require(block.timestamp >= policy.startTime && block.timestamp <= policy.endTime, "Policy not in valid period");
        require(_amount > 0 && _amount <= policy.coverage, "Invalid claim amount");

        claimCounter++;
        
        claims[claimCounter] = Claim({
            policyId: _policyId,
            claimant: msg.sender,
            amount: _amount,
            description: _description,
            status: ClaimStatus.Pending,
            timestamp: block.timestamp,
            payoutAmount: 0,
            rejectionReason: ""
        });

        emit ClaimFiled(_policyId, claimCounter, _amount);
        return claimCounter;
    }

    /**
     * @dev Approve a claim and process payout
     */
    function approveClaim(uint256 _claimId, uint256 _payoutAmount) 
        external 
        onlyOwner 
        whenNotPaused 
        nonReentrant 
    {
        require(_claimId > 0 && _claimId <= claimCounter, "Invalid claim ID");
        Claim storage claim = claims[_claimId];
        require(claim.status == ClaimStatus.Pending, "Claim already processed");
        require(_payoutAmount <= claim.amount, "Payout exceeds claim amount");
        require(address(this).balance >= _payoutAmount, "Insufficient contract balance");

        claim.status = ClaimStatus.Approved;
        claim.payoutAmount = _payoutAmount;
        
        // Update policy status
        policies[claim.policyId].status = PolicyStatus.Claimed;
        
        totalClaimsPaid += _payoutAmount;
        
        // Transfer payout
        payable(claim.claimant).transfer(_payoutAmount);

        emit ClaimApproved(_claimId, _payoutAmount);
    }

    /**
     * @dev Reject a claim
     */
    function rejectClaim(uint256 _claimId, string calldata _reason) 
        external 
        onlyOwner 
    {
        require(_claimId > 0 && _claimId <= claimCounter, "Invalid claim ID");
        Claim storage claim = claims[_claimId];
        require(claim.status == ClaimStatus.Pending, "Claim already processed");

        claim.status = ClaimStatus.Rejected;
        claim.rejectionReason = _reason;

        emit ClaimRejected(_claimId, _reason);
    }

    /**
     * @dev Get policy details
     */
    function getPolicy(uint256 _policyId) 
        external 
        view 
        validPolicy(_policyId) 
        returns (Policy memory) 
    {
        return policies[_policyId];
    }

    /**
     * @dev Get claim details
     */
    function getClaim(uint256 _claimId) 
        external 
        view 
        returns (Claim memory) 
    {
        require(_claimId > 0 && _claimId <= claimCounter, "Invalid claim ID");
        return claims[_claimId];
    }

    /**
     * @dev Get user's policies
     */
    function getUserPolicies(address _user) external view returns (uint256[] memory) {
        return userPolicies[_user];
    }

    /**
     * @dev Get contract statistics
     */
    function getContractStats() external view returns (
        uint256 totalPolicies,
        uint256 totalClaims,
        uint256 premiumsCollected,
        uint256 claimsPaid,
        uint256 contractBalance
    ) {
        return (
            policyCounter,
            claimCounter,
            totalPremiumsCollected,
            totalClaimsPaid,
            address(this).balance
        );
    }

    /**
     * @dev Emergency withdrawal function
     */
    function emergencyWithdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    /**
     * @dev Pause contract operations
     */
    function pause() external onlyOwner {
        _pause();
    }

    /**
     * @dev Unpause contract operations
     */
    function unpause() external onlyOwner {
        _unpause();
    }

    /**
     * @dev Receive function to accept ETH
     */
    receive() external payable {
        // Allow the contract to receive ETH
    }
}
