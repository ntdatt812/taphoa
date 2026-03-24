import api from '@/lib/api';
import { ApiResponse, DebtTransaction, PaginatedResponse, PaginationParams } from '@/types';

export interface DebtSummary {
  totalCustomerDebt: number;
  totalSupplierDebt: number;
  netDebt: number;
}

export interface DebtsParams extends PaginationParams {
  fromDate?: string;
  toDate?: string;
}

export const debtsService = {
  getSummary() {
    return api.get<ApiResponse<DebtSummary>>('/debts/summary').then((r) => r.data);
  },

  getCustomerDebts(params?: DebtsParams) {
    return api
      .get<ApiResponse<PaginatedResponse<DebtTransaction>>>('/debts/customers', { params })
      .then((r) => r.data);
  },

  getSupplierDebts(params?: DebtsParams) {
    return api
      .get<ApiResponse<PaginatedResponse<DebtTransaction>>>('/debts/suppliers', { params })
      .then((r) => r.data);
  },
};
