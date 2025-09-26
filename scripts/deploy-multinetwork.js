const { ethers } = require("hardhat");

/**
 * Multi-Network Deployment Script for Insurance Premium Contract
 * This script can deploy to any supported network based on the --network parameter
 */

async function deployToNetwork(networkName) {
  console.log(`🌐 Deploying to ${networkName.toUpperCase()} network...\n`);

  const [deployer] = await ethers.getSigners();
  const deployerAddress = await deployer.getAddress();
  const balance = await ethers.provider.getBalance(deployerAddress);

  console.log("📋 Deployment Details:");
  console.log("Network:", networkName);
  console.log("Deployer:", deployerAddress);
  console.log("Balance:", ethers.formatEther(balance), "ETH");

  // Check if we have enough balance for deployment
  const estimatedGasCost = ethers.parseEther("0.01"); // Rough estimate
  if (balance < estimatedGasCost) {
    throw new Error(`Insufficient balance. Need at least ${ethers.formatEther(estimatedGasCost)} ETH`);
  }

  // Deploy the contract
  console.log("\n🚀 Deploying InsurancePremium contract...");
  
  const InsurancePremium = await ethers.getContractFactory("InsurancePremium");
  
  // Get current gas price for better estimation
  const feeData = await ethers.provider.getFeeData();
  console.log("Gas Price:", ethers.formatUnits(feeData.gasPrice || 0, "gwei"), "gwei");

  const deploymentTx = await InsurancePremium.getDeployTransaction(deployerAddress);
  const estimatedGas = await ethers.provider.estimateGas(deploymentTx);
  console.log("Estimated Gas:", estimatedGas.toString());

  const insurancePremium = await InsurancePremium.deploy(deployerAddress);
  const deployTx = insurancePremium.deploymentTransaction();
  
  console.log("Deployment transaction:", deployTx?.hash);
  console.log("Waiting for confirmation...");

  await insurancePremium.waitForDeployment();
  const contractAddress = await insurancePremium.getAddress();
  
  console.log("✅ Contract deployed to:", contractAddress);

  // Wait for a few more confirmations on live networks
  if (networkName !== "localhost" && networkName !== "hardhat") {
    console.log("Waiting for additional confirmations...");
    const receipt = await deployTx?.wait(3); // Wait for 3 confirmations
    console.log("Confirmed in block:", receipt?.blockNumber);
  }

  // Verify contract deployment
  console.log("\n🔍 Verifying deployment...");
  
  try {
    const owner = await insurancePremium.owner();
    const basePremium = await insurancePremium.BASE_PREMIUM();
    const coverageRatio = await insurancePremium.COVERAGE_RATIO();
    
    console.log("Owner:", owner);
    console.log("Base Premium:", ethers.formatEther(basePremium), "ETH");
    console.log("Coverage Ratio:", coverageRatio.toString());
    
    if (owner !== deployerAddress) {
      throw new Error("Owner verification failed");
    }
    
    console.log("✅ Contract verification successful");
  } catch (error) {
    console.error("❌ Contract verification failed:", error.message);
    throw error;
  }

  // Network-specific post-deployment actions
  await performNetworkSpecificActions(networkName, insurancePremium, deployerAddress);

  // Save deployment information
  const deploymentInfo = {
    network: networkName,
    contractAddress,
    deployerAddress,
    deploymentTime: new Date().toISOString(),
    transactionHash: deployTx?.hash,
    blockNumber: await ethers.provider.getBlockNumber(),
    gasUsed: estimatedGas.toString(),
    contractVerified: true
  };

  console.log("\n📊 Deployment Summary:");
  console.log(JSON.stringify(deploymentInfo, null, 2));

  return deploymentInfo;
}

async function performNetworkSpecificActions(networkName, contract, deployerAddress) {
  console.log(`\n⚙️  Performing ${networkName}-specific actions...`);

  switch (networkName) {
    case "localhost":
    case "hardhat":
      await setupLocalTestEnvironment(contract);
      break;
      
    case "sepolia":
    case "goerli":
      await setupTestnetEnvironment(contract, deployerAddress);
      break;
      
    case "mainnet":
    case "polygon":
    case "bsc":
    case "avalanche":
    case "arbitrum":
    case "optimism":
      await setupMainnetEnvironment(contract);
      break;
      
    default:
      console.log("No specific actions defined for this network");
  }
}

async function setupLocalTestEnvironment(contract) {
  console.log("Setting up local test environment...");
  
  // Create a basic risk profile for testing
  const [, testUser] = await ethers.getSigners();
  if (testUser) {
    await contract.setRiskProfile(
      await testUser.getAddress(),
      30, // age
      720, // credit score
      1, // accident history
      25 // risk factor
    );
    console.log("Created test risk profile for:", await testUser.getAddress());
  }
}

async function setupTestnetEnvironment(contract, deployerAddress) {
  console.log("Setting up testnet environment...");
  
  // Set a risk profile for the deployer for testing
  await contract.setRiskProfile(
    deployerAddress,
    35, // age
    750, // credit score
    0, // accident history
    15 // risk factor
  );
  
  console.log("Created risk profile for deployer");
  console.log("🧪 Testnet setup complete - ready for testing!");
}

async function setupMainnetEnvironment(contract) {
  console.log("Setting up mainnet environment...");
  
  // For mainnet, we might want to pause the contract initially
  // await contract.pause();
  // console.log("Contract paused for initial setup");
  
  console.log("⚠️  Mainnet deployment complete - please review before enabling");
}

// Network validation
function validateNetwork(networkName) {
  const supportedNetworks = [
    "localhost", "hardhat", "mainnet", "sepolia", "goerli",
    "polygon", "mumbai", "bsc", "bscTestnet",
    "avalanche", "fuji", "fantom", "fantomTestnet",
    "arbitrum", "arbitrumGoerli", "optimism", "optimismGoerli"
  ];

  if (!supportedNetworks.includes(networkName)) {
    throw new Error(`Unsupported network: ${networkName}. Supported networks: ${supportedNetworks.join(", ")}`);
  }
}

async function main() {
  const networkName = network.name;
  
  console.log("🏗️  Insurance Premium Multi-Network Deployment\n");
  console.log("================================================\n");
  
  try {
    validateNetwork(networkName);
    
    const deploymentInfo = await deployToNetwork(networkName);
    
    console.log("\n🎉 Deployment completed successfully!");
    console.log("\n📋 Next Steps:");
    
    if (networkName === "localhost" || networkName === "hardhat") {
      console.log("1. Run tests: npx hardhat test");
      console.log("2. Interact with contract using Hardhat console");
    } else if (networkName.includes("testnet") || networkName.includes("Test") || networkName === "sepolia" || networkName === "goerli" || networkName === "mumbai" || networkName === "fuji") {
      console.log("1. Verify contract on block explorer");
      console.log("2. Test contract functionality");
      console.log("3. Update frontend configuration");
    } else {
      console.log("1. Verify contract on block explorer");
      console.log("2. Review contract settings");
      console.log("3. Enable contract operations if ready");
      console.log("4. Update frontend configuration");
      console.log("5. Monitor contract activity");
    }
    
    console.log(`\n📄 Contract Address: ${deploymentInfo.contractAddress}`);
    console.log(`🌐 Network: ${networkName}`);
    
  } catch (error) {
    console.error("\n❌ Deployment failed:");
    console.error(error.message);
    process.exit(1);
  }
}

// Execute deployment
main()
  .then(() => {
    console.log("\n✅ Multi-network deployment script completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Critical error:", error);
    process.exit(1);
  });
