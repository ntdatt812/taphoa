import api from '@/lib/api';
import { ApiResponse, PaginatedResponse, PaginationParams, PurchaseOrder } from '@/types';

export interface PurchaseOrdersParams extends PaginationParams {
  search?: string;
  supplierId?: string;
  status?: string;
  fromDate?: string;
  toDate?: string;
}

export interface CreatePurchaseOrderItemDto {
  productId: string;
  productUnitId: string;
  unitName: string;
  conversionRate: number;
  quantity: number;
  unitPrice: number;
}

export interface CreatePurchaseOrderDto {
  supplierId: string;
  note?: string;
  orderDate?: string;
  items: CreatePurchaseOrderItemDto[];
}

export interface UpdatePurchaseOrderDto {
  note?: string;
  items?: CreatePurchaseOrderItemDto[];
}

export interface ReceivePurchaseOrderDto {
  receivedDate?: string;
  paidAmount?: number;
  note?: string;
}

export const purchaseOrdersService = {
  getAll(params?: PurchaseOrdersParams) {
    return api
      .get<ApiResponse<PaginatedResponse<PurchaseOrder>>>('/purchase-orders', { params })
      .then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<PurchaseOrder>>(`/purchase-orders/${id}`).then((r) => r.data);
  },

  create(data: CreatePurchaseOrderDto) {
    return api.post<ApiResponse<PurchaseOrder>>('/purchase-orders', data).then((r) => r.data);
  },

  update(id: string, data: UpdatePurchaseOrderDto) {
    return api
      .patch<ApiResponse<PurchaseOrder>>(`/purchase-orders/${id}`, data)
      .then((r) => r.data);
  },

  confirm(id: string) {
    return api
      .patch<ApiResponse<PurchaseOrder>>(`/purchase-orders/${id}/confirm`)
      .then((r) => r.data);
  },

  receive(id: string, data?: ReceivePurchaseOrderDto) {
    return api
      .patch<ApiResponse<PurchaseOrder>>(`/purchase-orders/${id}/receive`, data)
      .then((r) => r.data);
  },

  cancel(id: string) {
    return api
      .patch<ApiResponse<PurchaseOrder>>(`/purchase-orders/${id}/cancel`)
      .then((r) => r.data);
  },
};
