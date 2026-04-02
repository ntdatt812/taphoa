import api from '@/lib/api';
import { ApiResponse, PurchaseOrder } from '@/types';

export interface ReorderSuggestion {
  productId: string;
  productName: string;
  sku: string;
  currentQty: number;
  minStock: number;
  suggestedQty: number;
  defaultUnitId: string | null;
  defaultUnitName: string | null;
}

export interface GeneratePOItemDto {
  productId: string;
  productUnitId: string;
  quantity: number;
  unitPrice: number;
}

export interface GeneratePODto {
  supplierId: string;
  items: GeneratePOItemDto[];
}

export const reorderService = {
  getSuggestions() {
    return api
      .get<ApiResponse<ReorderSuggestion[]>>('/reorder/suggestions')
      .then((r) => r.data);
  },

  generatePO(data: GeneratePODto) {
    return api
      .post<ApiResponse<PurchaseOrder>>('/reorder/generate-po', data)
      .then((r) => r.data);
  },
};
