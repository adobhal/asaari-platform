import axios, { AxiosInstance, AxiosError } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api/v1';

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor - add auth token
    this.client.interceptors.request.use(
      (config) => {
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('accessToken');
          if (token) {
            config.headers.Authorization = `Bearer ${token}`;
          }
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor - handle errors and token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        if (error.response?.status === 401 && typeof window !== 'undefined') {
          // Token expired, try to refresh
          const refreshToken = localStorage.getItem('refreshToken');
          if (refreshToken) {
            try {
              const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken,
              });
              const { tokens } = response.data;
              localStorage.setItem('accessToken', tokens.accessToken);
              localStorage.setItem('refreshToken', tokens.refreshToken);
              
              // Retry original request
              if (error.config) {
                error.config.headers.Authorization = `Bearer ${tokens.accessToken}`;
                return this.client.request(error.config);
              }
            } catch (refreshError) {
              // Refresh failed, logout
              localStorage.removeItem('accessToken');
              localStorage.removeItem('refreshToken');
              if (typeof window !== 'undefined') {
                window.location.href = '/login';
              }
            }
          } else {
            // No refresh token, redirect to login
            if (typeof window !== 'undefined') {
              window.location.href = '/login';
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async register(data: { email: string; password: string; role: string }) {
    const response = await this.client.post('/auth/register', data);
    return response.data;
  }

  async login(data: { email: string; password: string }) {
    const response = await this.client.post('/auth/login', data);
    if (response.data.tokens && typeof window !== 'undefined') {
      localStorage.setItem('accessToken', response.data.tokens.accessToken);
      localStorage.setItem('refreshToken', response.data.tokens.refreshToken);
    }
    return response.data;
  }

  async getCurrentUser() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  logout() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
  }

  // Pool endpoints
  async getPools(params?: { status?: string; marketplace?: boolean; skip?: number; take?: number }) {
    const response = await this.client.get('/pools', { params });
    return response.data;
  }

  async getPool(id: string) {
    const response = await this.client.get(`/pools/${id}`);
    return response.data;
  }

  async createPool(data: {
    name: string;
    description?: string;
    collateralType?: string;
    tags?: string[];
  }) {
    const response = await this.client.post('/pools', data);
    return response.data;
  }

  async updatePool(id: string, data: Partial<{
    name: string;
    description?: string;
    collateralType?: string;
    tags?: string[];
  }>) {
    const response = await this.client.put(`/pools/${id}`, data);
    return response.data;
  }

  async uploadLoans(poolId: string, loans: Array<{
    principal: number;
    rateBps: number;
    ltvBps?: number;
    collateralSats?: number;
  }>) {
    const response = await this.client.post(`/pools/${poolId}/loans/upload`, { loans });
    return response.data;
  }

  // Securitization endpoints
  async getSecuritizations(params?: {
    poolId?: string;
    status?: string;
    marketplace?: boolean;
    skip?: number;
    take?: number;
  }) {
    const response = await this.client.get('/securitizations', { params });
    return response.data;
  }

  async getSecuritization(id: string) {
    const response = await this.client.get(`/securitizations/${id}`);
    return response.data;
  }

  async createSecuritization(data: {
    poolId: string;
    name: string;
    description?: string;
    seniorCapital: number;
    mezzanineCapital: number;
    juniorCapital: number;
    seniorCouponBps: number;
    mezzanineCouponBps: number;
    reserveTopupPct: number;
    reserveCapPct: number;
  }) {
    const response = await this.client.post('/securitizations', data);
    return response.data;
  }

  async connectToMarketplace(id: string) {
    const response = await this.client.post(`/securitizations/${id}/marketplace/connect`);
    return response.data;
  }

  // Subscription endpoints
  async getSubscriptions(params?: {
    securitizationId?: string;
    trancheId?: string;
    status?: string;
  }) {
    const response = await this.client.get('/subscriptions', { params });
    return response.data;
  }

  async getSubscription(id: string) {
    const response = await this.client.get(`/subscriptions/${id}`);
    return response.data;
  }

  async createSubscription(data: {
    securitizationId: string;
    trancheId: string;
    address: string;
    amount: number;
    paymentMethod: string;
    paymentDetails?: Record<string, any>;
  }) {
    const response = await this.client.post('/subscriptions', data);
    return response.data;
  }

  async confirmPayment(paymentId: string) {
    const response = await this.client.post('/subscriptions/payments/confirm', { paymentId });
    return response.data;
  }

  // Whitelist endpoints
  async addToWhitelist(poolId: string, address: string) {
    const response = await this.client.post(`/pools/${poolId}/whitelist`, { address });
    return response.data;
  }

  async removeFromWhitelist(poolId: string, address: string) {
    const response = await this.client.delete(`/pools/${poolId}/whitelist/${address}`);
    return response.data;
  }

  async getWhitelist(poolId: string) {
    const response = await this.client.get(`/pools/${poolId}/whitelist`);
    return response.data;
  }

  // Remittance endpoints
  async recordRemittance(securitizationId: string, amount: number, period?: string, notes?: string) {
    const response = await this.client.post(`/securitizations/${securitizationId}/remittance`, {
      amount,
      period,
      notes,
    });
    return response.data;
  }

  async getRemittances(securitizationId: string) {
    const response = await this.client.get(`/securitizations/${securitizationId}/remittance`);
    return response.data;
  }

  // Epoch distribution endpoints
  async distributeEpoch(securitizationId: string, epochId?: number) {
    const response = await this.client.post(`/securitizations/${securitizationId}/distribute`, {
      epochId,
    });
    return response.data;
  }

  async getEpoch(securitizationId: string, epochId: number) {
    const response = await this.client.get(`/securitizations/${securitizationId}/epoch/${epochId}`);
    return response.data;
  }

  async getEpochs(securitizationId: string) {
    const response = await this.client.get(`/securitizations/${securitizationId}/epochs`);
    return response.data;
  }

  // Claim endpoints
  async claimDistribution(securitizationId: string, epochId: number, trancheId: string, address: string) {
    const response = await this.client.post(`/securitizations/${securitizationId}/claim`, {
      epochId,
      trancheId,
      address,
    });
    return response.data;
  }

  async getClaimableAmount(securitizationId: string, epochId: number, trancheId: string, address: string) {
    const response = await this.client.get(`/securitizations/${securitizationId}/claimable`, {
      params: { epochId, trancheId, address },
    });
    return response.data;
  }

  async getUserClaims() {
    const response = await this.client.get('/claims');
    return response.data;
  }

  // Capital return endpoints
  async calculateCapitalReturn(securitizationId: string) {
    const response = await this.client.post(`/securitizations/${securitizationId}/capital-return`);
    return response.data;
  }

  async getCapitalReturn(securitizationId: string) {
    const response = await this.client.get(`/securitizations/${securitizationId}/capital-return`);
    return response.data;
  }

  async claimCapitalReturn(securitizationId: string, trancheId: string, address: string) {
    const response = await this.client.post(`/securitizations/${securitizationId}/capital-return/claim`, {
      trancheId,
      address,
    });
    return response.data;
  }

  // Loan generation endpoints
  async generateLoans(poolId: string, params?: { numLoans?: number; totalPrincipal?: number; seed?: number; btcPriceUsd?: number }) {
    const response = await this.client.post(`/pools/${poolId}/loans/generate`, params || {});
    return response.data;
  }
}

export const api = new ApiClient();
