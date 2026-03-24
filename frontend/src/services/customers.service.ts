import api from '@/lib/api';
import {
  ApiResponse,
  Customer,
  DebtTransaction,
  PaginatedResponse,
  PaginationParams,
} from '@/types';

export interface CustomersParams extends PaginationParams {
  search?: string;
  isActive?: boolean;
}

export interface CreateCustomerDto {
  code?: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  debtLimit?: number;
  note?: string;
}

export interface UpdateCustomerDto extends Partial<CreateCustomerDto> {}

export const customersService = {
  getAll(params?: CustomersParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Customer>>>('/customers', { params })
      .then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<Customer>>(`/customers/${id}`).then((r) => r.data);
  },

  create(data: CreateCustomerDto) {
    return api.post<ApiResponse<Customer>>('/customers', data).then((r) => r.data);
  },

  update(id: string, data: UpdateCustomerDto) {
    return api.patch<ApiResponse<Customer>>(`/customers/${id}`, data).then((r) => r.data);
  },

  deactivate(id: string) {
    return api.patch<ApiResponse<Customer>>(`/customers/${id}/deactivate`).then((r) => r.data);
  },

  getDebts(id: string, params?: PaginationParams) {
    return api
      .get<ApiResponse<PaginatedResponse<DebtTransaction>>>(`/customers/${id}/debts`, { params })
      .then((r) => r.data);
  },
};
