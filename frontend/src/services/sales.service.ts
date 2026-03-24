import api from '@/lib/api';
import { ApiResponse, PaginatedResponse, PaginationParams, Sale } from '@/types';

export interface SalesParams extends PaginationParams {
  search?: string;
  customerId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
}

export interface CreateSaleItemDto {
  productId: string;
  productUnitId: string;
  unitName: string;
  conversionRate: number;
  quantity: number;
  unitPrice: number;
  discount?: number;
}

export interface CreateSaleDto {
  customerId?: string;
  discountAmount?: number;
  paymentMethod: 'CASH' | 'TRANSFER' | 'MIXED';
  paidAmount: number;
  note?: string;
  items: CreateSaleItemDto[];
}

export interface ReturnSaleDto {
  reason?: string;
  items?: Array<{ saleItemId: string; quantity: number }>;
}

export const salesService = {
  getAll(params?: SalesParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Sale>>>('/sales', { params })
      .then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<Sale>>(`/sales/${id}`).then((r) => r.data);
  },

  getToday(params?: PaginationParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Sale>>>('/sales/today', { params })
      .then((r) => r.data);
  },

  create(data: CreateSaleDto) {
    return api.post<ApiResponse<Sale>>('/sales', data).then((r) => r.data);
  },

  returnSale(id: string, data?: ReturnSaleDto) {
    return api.post<ApiResponse<Sale>>(`/sales/${id}/return`, data).then((r) => r.data);
  },
};
