import api from '@/lib/api';

export interface CreateBatchDto {
  productId: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  note?: string;
}

export const batchesService = {
  getAll(params?: any) {
    return api.get('/batches', { params }).then((r) => r.data);
  },

  getExpiring(days: number = 30) {
    return api.get('/batches/expiring', { params: { days } }).then((r) => r.data);
  },

  getExpired() {
    return api.get('/batches/expired').then((r) => r.data);
  },

  create(data: CreateBatchDto) {
    return api.post('/batches', data).then((r) => r.data);
  },
};
