import api from '@/lib/api';
import { ApiResponse, PaginatedResponse, PaginationParams, Payment } from '@/types';

export interface PaymentsParams extends PaginationParams {
  partyType?: 'CUSTOMER' | 'SUPPLIER';
  partyId?: string;
  paymentType?: 'PAYMENT_IN' | 'PAYMENT_OUT';
  fromDate?: string;
  toDate?: string;
}

export interface CreatePaymentDto {
  partyType: 'CUSTOMER' | 'SUPPLIER';
  partyId: string;
  paymentType: 'PAYMENT_IN' | 'PAYMENT_OUT';
  amount: number;
  paymentMethod: 'CASH' | 'TRANSFER';
  referenceType?: string;
  referenceId?: string;
  note?: string;
  paymentDate?: string;
}

export const paymentsService = {
  getAll(params?: PaymentsParams) {
    return api
      .get<ApiResponse<PaginatedResponse<Payment>>>('/payments', { params })
      .then((r) => r.data);
  },

  getById(id: string) {
    return api.get<ApiResponse<Payment>>(`/payments/${id}`).then((r) => r.data);
  },

  create(data: CreatePaymentDto) {
    return api.post<ApiResponse<Payment>>('/payments', data).then((r) => r.data);
  },
};
