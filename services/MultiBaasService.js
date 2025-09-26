const axios = require('axios');
const { ethers } = require('hardhat');

/**
 * MultiBaas Integration Service for Insurance Premium Contract
 * This service provides enterprise-grade blockchain middleware capabilities
 */
class MultiBaasService {
  constructor(config) {
    this.apiUrl = config.apiUrl || process.env.MULTIBAAS_API_URL;
    this.apiKey = config.apiKey || process.env.MULTIBAAS_API_KEY;
    this.deploymentId = config.deploymentId || process.env.MULTIBAAS_DEPLOYMENT_ID;
    this.chainId = config.chainId || process.env.MULTIBAAS_CHAIN_ID;
    this.chainLabel = config.chainLabel || process.env.MULTIBAAS_CHAIN_LABEL;
    
    if (!this.apiUrl || !this.apiKey) {
      throw new Error('MultiBaas API URL and API Key are required');
    }

    this.client = axios.create({
      baseURL: this.apiUrl,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Deploy contract through MultiBaas
   */
  async deployContract(contractData, constructorParams = []) {
    console.log('🚀 Deploying contract through MultiBaas...');
    
    try {
      const deploymentPayload = {
        contractName: 'InsurancePremium',
        contractLabel: process.env.MULTIBAAS_CONTRACT_LABEL || 'InsurancePremium',
        addressLabel: process.env.MULTIBAAS_ADDRESS_LABEL || 'insurance_premium_main',
        args: constructorParams,
        value: '0',
        from: contractData.deployerAddress,
        gas: contractData.gasLimit || '3000000',
        gasPrice: contractData.gasPrice || 'auto',
      };

      const response = await this.client.post(
        `/api/v0/chains/${this.chainLabel}/addresses`,
        deploymentPayload
      );

      console.log('✅ Contract deployed successfully through MultiBaas');
      return {
        success: true,
        transactionHash: response.data.result.hash,
        contractAddress: response.data.result.contractAddress,
        multiBaasResponse: response.data,
      };
    } catch (error) {
      console.error('❌ MultiBaas deployment failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Register existing contract with MultiBaas
   */
  async registerContract(contractAddress, abi) {
    console.log('📝 Registering contract with MultiBaas...');
    
    try {
      const registrationPayload = {
        contractName: 'InsurancePremium',
        contractLabel: process.env.MULTIBAAS_CONTRACT_LABEL || 'InsurancePremium',
        addressLabel: process.env.MULTIBAAS_ADDRESS_LABEL || 'insurance_premium_main',
        address: contractAddress,
        abi: abi,
      };

      const response = await this.client.post(
        `/api/v0/chains/${this.chainLabel}/addresses`,
        registrationPayload
      );

      console.log('✅ Contract registered successfully with MultiBaas');
      return response.data;
    } catch (error) {
      console.error('❌ MultiBaas registration failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Set up event monitoring for insurance contract
   */
  async setupEventMonitoring(contractAddress) {
    console.log('📡 Setting up event monitoring...');
    
    const events = [
      'PolicyCreated',
      'PremiumPaid',
      'ClaimFiled',
      'ClaimApproved',
      'ClaimRejected',
      'RiskFactorUpdated'
    ];

    try {
      for (const eventName of events) {
        const eventSubscription = {
          contractAddress: contractAddress,
          eventName: eventName,
          webhookUrl: process.env.MULTIBAAS_WEBHOOK_URL,
          isActive: true,
        };

        await this.client.post(
          `/api/v0/chains/${this.chainLabel}/event-monitors`,
          eventSubscription
        );

        console.log(`✅ Event monitoring set up for: ${eventName}`);
      }
      
      return { success: true, eventsMonitored: events };
    } catch (error) {
      console.error('❌ Event monitoring setup failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create premium calculation through MultiBaas
   */
  async calculatePremium(contractAddress, coverage, riskLevel, userAddress) {
    console.log('💰 Calculating premium through MultiBaas...');
    
    try {
      const callPayload = {
        contractAddress: contractAddress,
        method: 'calculatePremium',
        args: [coverage, riskLevel, userAddress],
        from: userAddress,
      };

      const response = await this.client.post(
        `/api/v0/chains/${this.chainLabel}/contracts/call`,
        callPayload
      );

      return {
        premium: response.data.result.output,
        gasEstimate: response.data.result.gasUsed,
        multiBaasResponse: response.data,
      };
    } catch (error) {
      console.error('❌ Premium calculation failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create policy through MultiBaas
   */
  async createPolicy(contractAddress, policyData, fromAddress) {
    console.log('📄 Creating policy through MultiBaas...');
    
    try {
      const transactionPayload = {
        contractAddress: contractAddress,
        method: 'createPolicy',
        args: [policyData.coverage, policyData.duration, policyData.riskLevel],
        value: policyData.premium,
        from: fromAddress,
        gas: '300000',
        gasPrice: 'auto',
      };

      const response = await this.client.post(
        `/api/v0/chains/${this.chainLabel}/contracts/transactions`,
        transactionPayload
      );

      console.log('✅ Policy creation transaction submitted through MultiBaas');
      return {
        transactionHash: response.data.result.hash,
        policyId: response.data.result.events?.PolicyCreated?.policyId,
        multiBaasResponse: response.data,
      };
    } catch (error) {
      console.error('❌ Policy creation failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * File claim through MultiBaas
   */
  async fileClaim(contractAddress, claimData, fromAddress) {
    console.log('🔍 Filing claim through MultiBaas...');
    
    try {
      const transactionPayload = {
        contractAddress: contractAddress,
        method: 'fileClaim',
        args: [claimData.policyId, claimData.amount, claimData.description],
        from: fromAddress,
        gas: '200000',
        gasPrice: 'auto',
      };

      const response = await this.client.post(
        `/api/v0/chains/${this.chainLabel}/contracts/transactions`,
        transactionPayload
      );

      console.log('✅ Claim filing transaction submitted through MultiBaas');
      return {
        transactionHash: response.data.result.hash,
        claimId: response.data.result.events?.ClaimFiled?.claimId,
        multiBaasResponse: response.data,
      };
    } catch (error) {
      console.error('❌ Claim filing failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get contract analytics from MultiBaas
   */
  async getContractAnalytics(contractAddress, timeRange = '24h') {
    console.log('📊 Retrieving contract analytics...');
    
    try {
      const response = await this.client.get(
        `/api/v0/chains/${this.chainLabel}/addresses/${contractAddress}/analytics?range=${timeRange}`
      );

      return {
        transactions: response.data.result.transactions,
        gasUsage: response.data.result.gasUsage,
        eventCounts: response.data.result.events,
        userActivity: response.data.result.users,
      };
    } catch (error) {
      console.error('❌ Analytics retrieval failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Set up HSM wallet for secure key management
   */
  async setupHSMWallet() {
    console.log('🔐 Setting up HSM wallet...');
    
    try {
      const walletPayload = {
        walletId: process.env.MULTIBAAS_HSM_WALLET_ID,
        keyName: process.env.MULTIBAAS_HSM_KEY_NAME,
        keyType: 'secp256k1',
        purpose: 'insurance_premium_operations',
      };

      const response = await this.client.post(
        '/api/v0/wallets',
        walletPayload
      );

      console.log('✅ HSM wallet configured successfully');
      return response.data;
    } catch (error) {
      console.error('❌ HSM wallet setup failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Monitor contract performance and health
   */
  async getContractHealth(contractAddress) {
    console.log('❤️ Checking contract health...');
    
    try {
      const response = await this.client.get(
        `/api/v0/chains/${this.chainLabel}/addresses/${contractAddress}/health`
      );

      return {
        isHealthy: response.data.result.status === 'healthy',
        gasEfficiency: response.data.result.gasEfficiency,
        transactionSuccessRate: response.data.result.successRate,
        lastActivity: response.data.result.lastActivity,
        recommendations: response.data.result.recommendations,
      };
    } catch (error) {
      console.error('❌ Health check failed:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Set up automated alerts
   */
  async setupAlerts(contractAddress) {
    console.log('🚨 Setting up automated alerts...');
    
    const alerts = [
      {
        name: 'high_claim_volume',
        condition: 'event_count > 10 in 1h',
        event: 'ClaimFiled',
        action: 'email',
        recipient: process.env.MULTIBAAS_ALERT_EMAIL,
      },
      {
        name: 'large_premium_payment',
        condition: 'value > 10 ETH',
        event: 'PremiumPaid',
        action: 'webhook',
        endpoint: process.env.MULTIBAAS_WEBHOOK_URL,
      },
      {
        name: 'contract_paused',
        condition: 'function_called',
        method: 'pause',
        action: 'email',
        recipient: process.env.MULTIBAAS_ALERT_EMAIL,
      },
    ];

    try {
      for (const alert of alerts) {
        const alertPayload = {
          contractAddress: contractAddress,
          ...alert,
        };

        await this.client.post(
          `/api/v0/chains/${this.chainLabel}/alerts`,
          alertPayload
        );

        console.log(`✅ Alert set up: ${alert.name}`);
      }

      return { success: true, alertsConfigured: alerts.length };
    } catch (error) {
      console.error('❌ Alert setup failed:', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = { MultiBaasService };
