const { MultiBaasService } = require("../services/MultiBaasService");
const fs = require("fs");
const path = require("path");

/**
 * MultiBaas Management and Monitoring Dashboard
 * Interactive CLI for managing MultiBaas integrations
 */

class MultiBaasDashboard {
  constructor() {
    this.multiBaas = null;
    this.contractAddress = null;
  }

  async initialize() {
    console.log("🔥 MultiBaas Insurance Premium Dashboard");
    console.log("=======================================\n");

    // Load configuration
    require('dotenv').config();

    const config = {
      apiUrl: process.env.MULTIBAAS_API_URL,
      apiKey: process.env.MULTIBAAS_API_KEY,
      deploymentId: process.env.MULTIBAAS_DEPLOYMENT_ID,
      chainId: process.env.MULTIBAAS_CHAIN_ID || '31337',
      chainLabel: process.env.MULTIBAAS_CHAIN_LABEL || 'localhost',
    };

    if (!config.apiUrl || !config.apiKey) {
      throw new Error("MultiBaas API URL and API Key are required. Please check your .env file.");
    }

    this.multiBaas = new MultiBaasService(config);
    
    // Load contract address from deployment files
    this.contractAddress = await this.loadContractAddress();
    
    console.log("📋 Configuration:");
    console.log("API URL:", config.apiUrl);
    console.log("Chain:", config.chainLabel);
    console.log("Contract:", this.contractAddress || "Not found");
    console.log("");
  }

  async loadContractAddress() {
    try {
      const deploymentsDir = path.join(__dirname, "..", "deployments");
      const files = fs.readdirSync(deploymentsDir);
      
      for (const file of files) {
        if (file.includes("multibaas") && file.endsWith(".json")) {
          const data = JSON.parse(fs.readFileSync(path.join(deploymentsDir, file), 'utf8'));
          if (data.contractAddress) {
            return data.contractAddress;
          }
        }
      }
    } catch (error) {
      console.log("⚠️ Could not load contract address from deployment files");
    }
    return null;
  }

  async showMainMenu() {
    console.log("🎛️ MultiBaas Dashboard - Main Menu");
    console.log("==================================");
    console.log("1. Contract Analytics");
    console.log("2. Health Check");
    console.log("3. Event Monitoring Status");
    console.log("4. Test Contract Functions");
    console.log("5. Alert Management");
    console.log("6. HSM Wallet Status");
    console.log("7. Performance Metrics");
    console.log("8. Real-time Monitoring");
    console.log("9. Exit");
    console.log("");
  }

  async showContractAnalytics() {
    console.log("\n📊 Contract Analytics");
    console.log("=====================");

    if (!this.contractAddress) {
      console.log("❌ No contract address found. Please deploy first.");
      return;
    }

    try {
      const analytics = await this.multiBaas.getContractAnalytics(this.contractAddress, '24h');
      
      console.log("📈 24-Hour Analytics:");
      console.log("Transactions:", analytics.transactions || 0);
      console.log("Gas Used:", analytics.gasUsage || 0);
      console.log("Active Users:", analytics.userActivity || 0);
      
      if (analytics.eventCounts) {
        console.log("\n📡 Event Counts:");
        Object.entries(analytics.eventCounts).forEach(([event, count]) => {
          console.log(`  ${event}: ${count}`);
        });
      }

    } catch (error) {
      console.log("❌ Failed to retrieve analytics:", error.message);
    }
  }

  async showHealthCheck() {
    console.log("\n❤️ Contract Health Check");
    console.log("========================");

    if (!this.contractAddress) {
      console.log("❌ No contract address found. Please deploy first.");
      return;
    }

    try {
      const health = await this.multiBaas.getContractHealth(this.contractAddress);
      
      console.log("Status:", health.isHealthy ? "✅ Healthy" : "⚠️ Needs Attention");
      console.log("Gas Efficiency:", health.gasEfficiency || "N/A");
      console.log("Success Rate:", health.transactionSuccessRate || "N/A");
      console.log("Last Activity:", health.lastActivity || "N/A");
      
      if (health.recommendations && health.recommendations.length > 0) {
        console.log("\n💡 Recommendations:");
        health.recommendations.forEach((rec, index) => {
          console.log(`  ${index + 1}. ${rec}`);
        });
      }

    } catch (error) {
      console.log("❌ Health check failed:", error.message);
    }
  }

  async testContractFunctions() {
    console.log("\n🧪 Testing Contract Functions");
    console.log("=============================");

    if (!this.contractAddress) {
      console.log("❌ No contract address found. Please deploy first.");
      return;
    }

    try {
      // Test premium calculation
      console.log("Testing premium calculation...");
      const premiumResult = await this.multiBaas.calculatePremium(
        this.contractAddress,
        "10000000000000000000", // 10 ETH
        0, // Low risk
        "0x0000000000000000000000000000000000000000" // Test address
      );

      console.log("✅ Premium Calculation Test Passed");
      console.log("Premium:", premiumResult.premium);
      console.log("Gas Estimate:", premiumResult.gasEstimate);

      // Add more function tests here
      console.log("\n✅ All function tests completed successfully!");

    } catch (error) {
      console.log("❌ Function testing failed:", error.message);
    }
  }

  async showRealTimeMonitoring() {
    console.log("\n📡 Real-time Contract Monitoring");
    console.log("===============================");
    console.log("Monitoring contract events... (Press Ctrl+C to stop)");

    if (!this.contractAddress) {
      console.log("❌ No contract address found. Please deploy first.");
      return;
    }

    // Simulate real-time monitoring
    const monitoringInterval = setInterval(async () => {
      try {
        const health = await this.multiBaas.getContractHealth(this.contractAddress);
        const timestamp = new Date().toLocaleTimeString();
        
        console.log(`[${timestamp}] Status: ${health.isHealthy ? "✅" : "⚠️"} | Activity: ${health.lastActivity || "None"}`);
        
      } catch (error) {
        console.log(`[${new Date().toLocaleTimeString()}] ❌ Monitoring error:`, error.message);
      }
    }, 10000); // Check every 10 seconds

    // Allow graceful shutdown
    process.on('SIGINT', () => {
      clearInterval(monitoringInterval);
      console.log("\n📡 Monitoring stopped");
      process.exit(0);
    });
  }

  async generateReport() {
    console.log("\n📄 Generating MultiBaas Integration Report");
    console.log("==========================================");

    const report = {
      timestamp: new Date().toISOString(),
      contractAddress: this.contractAddress,
      multiBaasConfig: {
        apiUrl: this.multiBaas.apiUrl,
        chainLabel: this.multiBaas.chainLabel,
        chainId: this.multiBaas.chainId,
      },
      analytics: null,
      healthStatus: null,
      features: {
        eventMonitoring: true,
        alerts: true,
        analytics: true,
        hsm: !!process.env.MULTIBAAS_HSM_WALLET_ID,
      },
    };

    try {
      if (this.contractAddress) {
        report.analytics = await this.multiBaas.getContractAnalytics(this.contractAddress, '7d');
        report.healthStatus = await this.multiBaas.getContractHealth(this.contractAddress);
      }

      // Save report
      const reportsDir = path.join(__dirname, "..", "reports");
      if (!fs.existsSync(reportsDir)) {
        fs.mkdirSync(reportsDir);
      }

      const reportFile = path.join(reportsDir, `multibaas_report_${Date.now()}.json`);
      fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));

      console.log("✅ Report generated successfully!");
      console.log("Report saved to:", reportFile);

      // Display summary
      console.log("\n📊 Report Summary:");
      console.log("Contract Status:", report.healthStatus?.isHealthy ? "Healthy" : "Needs Attention");
      console.log("7-Day Transactions:", report.analytics?.transactions || 0);
      console.log("Features Enabled:", Object.values(report.features).filter(Boolean).length);

    } catch (error) {
      console.log("❌ Report generation failed:", error.message);
    }
  }
}

async function main() {
  const dashboard = new MultiBaasDashboard();

  try {
    await dashboard.initialize();

    // Command line argument handling
    const command = process.argv[2];

    switch (command) {
      case 'analytics':
        await dashboard.showContractAnalytics();
        break;
      case 'health':
        await dashboard.showHealthCheck();
        break;
      case 'test':
        await dashboard.testContractFunctions();
        break;
      case 'monitor':
        await dashboard.showRealTimeMonitoring();
        break;
      case 'report':
        await dashboard.generateReport();
        break;
      default:
        await dashboard.showMainMenu();
        console.log("💡 Usage:");
        console.log("node scripts/multibaas-dashboard.js [command]");
        console.log("Commands: analytics, health, test, monitor, report");
    }

  } catch (error) {
    console.error("❌ Dashboard error:", error.message);
    
    if (error.message.includes("MultiBaas API")) {
      console.log("\n💡 Setup Instructions:");
      console.log("1. Sign up for MultiBaas at https://www.curvegrid.com/multibaas/");
      console.log("2. Create a deployment and get your API credentials");
      console.log("3. Update your .env file with MultiBaas configuration");
      console.log("4. Run the MultiBaas deployment script");
    }
    
    process.exit(1);
  }
}

// Allow direct execution or import
if (require.main === module) {
  main();
}

module.exports = { MultiBaasDashboard };
