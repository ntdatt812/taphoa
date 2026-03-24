import api from '@/lib/api';
import { ApiResponse, DailySummary, RevenueData, TopProduct } from '@/types';

export interface ReportDateParams {
  fromDate?: string;
  toDate?: string;
  period?: 'day' | 'week' | 'month' | 'year';
}

export interface InventoryValueReport {
  totalCostValue: number;
  totalProducts: number;
  categories: Array<{ categoryName: string; totalValue: number; productCount: number }>;
}

export interface DebtSummaryReport {
  totalCustomerDebt: number;
  totalSupplierDebt: number;
  netDebt: number;
  topDebtors: Array<{ id: string; name: string; debt: number }>;
}

export interface CashflowReport {
  totalIn: number;
  totalOut: number;
  net: number;
  items: Array<{ date: string; in: number; out: number }>;
}

export const reportsService = {
  getRevenue(params?: ReportDateParams) {
    return api
      .get<ApiResponse<RevenueData[]>>('/reports/revenue', { params })
      .then((r) => r.data);
  },

  getProfit(params?: ReportDateParams) {
    return api
      .get<ApiResponse<RevenueData[]>>('/reports/profit', { params })
      .then((r) => r.data);
  },

  getTopProducts(params?: ReportDateParams & { limit?: number }) {
    return api
      .get<ApiResponse<TopProduct[]>>('/reports/top-products', { params })
      .then((r) => r.data);
  },

  getInventoryValue() {
    return api
      .get<ApiResponse<InventoryValueReport>>('/reports/inventory-value')
      .then((r) => r.data);
  },

  getDebtSummary() {
    return api
      .get<ApiResponse<DebtSummaryReport>>('/reports/debt-summary')
      .then((r) => r.data);
  },

  getCashflow(params?: ReportDateParams) {
    return api
      .get<ApiResponse<CashflowReport>>('/reports/cashflow', { params })
      .then((r) => r.data);
  },

  getDailySummary(params?: { fromDate?: string; toDate?: string }) {
    return api
      .get<ApiResponse<DailySummary[]>>('/reports/daily-summary', { params })
      .then((r) => r.data);
  },
};
