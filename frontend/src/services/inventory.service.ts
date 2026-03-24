import api from '@/lib/api';
import {
  ApiResponse,
  Inventory,
  InventoryTransaction,
  PaginatedResponse,
  PaginationParams,
} from '@/types';

export interface InventoryParams extends PaginationParams {
  search?: string;
  categoryId?: string;
  lowStock?: boolean;
}

export interface InventoryValueResponse {
  totalCostValue: number;
  totalProducts: number;
}

export const inventoryService = {
  getAll(params?: InventoryParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Inventory>>>('/inventory', { params })
      .then((r) => r.data);
  },

  getByProductId(productId: string) {
    return api
      .get<ApiResponse<Inventory>>(`/inventory/product/${productId}`)
      .then((r) => r.data);
  },

  getTransactions(params?: PaginationParams & { productId?: string; referenceType?: string }) {
    return api
      .get<ApiResponse<PaginatedResponse<InventoryTransaction>>>('/inventory/transactions', {
        params,
      })
      .then((r) => r.data);
  },

  getLowStock(params?: PaginationParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Inventory>>>('/inventory/low-stock', { params })
      .then((r) => r.data);
  },

  getValue() {
    return api
      .get<ApiResponse<InventoryValueResponse>>('/inventory/value')
      .then((r) => r.data);
  },
};
