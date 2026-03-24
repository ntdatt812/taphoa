import api from '@/lib/api';
import {
  ApiResponse,
  DebtTransaction,
  PaginatedResponse,
  PaginationParams,
  Supplier,
} from '@/types';

export interface SuppliersParams extends PaginationParams {
  search?: string;
  isActive?: boolean;
}

export interface CreateSupplierDto {
  code?: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  contactPerson?: string;
  taxCode?: string;
  note?: string;
}

export interface UpdateSupplierDto extends Partial<CreateSupplierDto> {}

export const suppliersService = {
  getAll(params?: SuppliersParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Supplier>>>('/suppliers', { params })
      .then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<Supplier>>(`/suppliers/${id}`).then((r) => r.data);
  },

  create(data: CreateSupplierDto) {
    return api.post<ApiResponse<Supplier>>('/suppliers', data).then((r) => r.data);
  },

  update(id: string, data: UpdateSupplierDto) {
    return api.patch<ApiResponse<Supplier>>(`/suppliers/${id}`, data).then((r) => r.data);
  },

  deactivate(id: string) {
    return api.patch<ApiResponse<Supplier>>(`/suppliers/${id}/deactivate`).then((r) => r.data);
  },

  getDebts(id: string, params?: PaginationParams) {
    return api
      .get<ApiResponse<PaginatedResponse<DebtTransaction>>>(`/suppliers/${id}/debts`, { params })
      .then((r) => r.data);
  },
};
