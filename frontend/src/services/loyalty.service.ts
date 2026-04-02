import api from '@/lib/api';

export interface AdjustPointsDto {
  customerId: string;
  points: number;
  note?: string;
}

export interface RedeemPointsDto {
  customerId: string;
  points: number;
  note?: string;
}

export const loyaltyService = {
  getCustomerPoints(customerId: string) {
    return api.get(`/loyalty/customers/${customerId}`).then((r) => r.data);
  },

  getTransactions(customerId: string, params?: any) {
    return api.get(`/loyalty/customers/${customerId}/transactions`, { params }).then((r) => r.data);
  },

  adjustPoints(data: AdjustPointsDto) {
    return api.post('/loyalty/adjust', data).then((r) => r.data);
  },

  redeemPoints(data: RedeemPointsDto) {
    return api.post('/loyalty/redeem', data).then((r) => r.data);
  },
};
