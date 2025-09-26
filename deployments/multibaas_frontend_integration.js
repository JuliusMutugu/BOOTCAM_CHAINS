
// MultiBaas Frontend Integration for Insurance Premium Contract
// Generated on: 2025-09-26T22:53:52.239Z

import axios from 'axios';

export class MultiBaasInsuranceService {
  constructor() {
    this.apiUrl = 'http://localhost:8080';
    this.apiKey = process.env.MULTIBAAS_API_KEY;
    this.chainLabel = 'localhost';
    this.contractAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3';
    
    this.client = axios.create({
      baseURL: this.apiUrl,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  // Calculate premium through MultiBaas
  async calculatePremium(coverage, riskLevel, userAddress) {
    const response = await this.client.post(
      `/api/v0/chains/${this.chainLabel}/contracts/call`,
      {
        contractAddress: this.contractAddress,
        method: 'calculatePremium',
        args: [coverage, riskLevel, userAddress],
        from: userAddress,
      }
    );
    return response.data.result.output;
  }

  // Create policy through MultiBaas
  async createPolicy(policyData, fromAddress) {
    const response = await this.client.post(
      `/api/v0/chains/${this.chainLabel}/contracts/transactions`,
      {
        contractAddress: this.contractAddress,
        method: 'createPolicy',
        args: [policyData.coverage, policyData.duration, policyData.riskLevel],
        value: policyData.premium,
        from: fromAddress,
        gas: '300000',
      }
    );
    return response.data.result;
  }

  // File claim through MultiBaas
  async fileClaim(claimData, fromAddress) {
    const response = await this.client.post(
      `/api/v0/chains/${this.chainLabel}/contracts/transactions`,
      {
        contractAddress: this.contractAddress,
        method: 'fileClaim',
        args: [claimData.policyId, claimData.amount, claimData.description],
        from: fromAddress,
        gas: '200000',
      }
    );
    return response.data.result;
  }

  // Get contract analytics
  async getAnalytics(timeRange = '24h') {
    const response = await this.client.get(
      `/api/v0/chains/${this.chainLabel}/addresses/${this.contractAddress}/analytics?range=${timeRange}`
    );
    return response.data.result;
  }

  // Get contract health
  async getContractHealth() {
    const response = await this.client.get(
      `/api/v0/chains/${this.chainLabel}/addresses/${this.contractAddress}/health`
    );
    return response.data.result;
  }

  // Subscribe to events
  setupEventSubscription(callback) {
    // WebSocket connection for real-time events
    const ws = new WebSocket(`${this.apiUrl.replace('https', 'wss')}/ws/events`);
    
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.contractAddress === this.contractAddress) {
        callback(data);
      }
    };

    return ws;
  }
}

// Usage Examples:
// const service = new MultiBaasInsuranceService();
// const premium = await service.calculatePremium('10000000000000000000', 0, userAddress);
// const policy = await service.createPolicy(policyData, userAddress);
// const analytics = await service.getAnalytics('7d');
