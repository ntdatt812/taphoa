import api from '@/lib/api';

export interface CreatePromotionDto {
  name: string;
  type: 'PERCENTAGE' | 'FIXED_AMOUNT' | 'BUY_X_GET_Y';
  value: number;
  startDate: string;
  endDate: string;
  productIds?: string[];
  isActive?: boolean;
}

export interface UpdatePromotionDto extends Partial<CreatePromotionDto> {}

export const promotionsService = {
  getAll(params?: any) {
    return api.get('/promotions', { params }).then((r) => r.data);
  },

  getById(id: string) {
    return api.get(`/promotions/${id}`).then((r) => r.data);
  },

  create(data: CreatePromotionDto) {
    return api.post('/promotions', data).then((r) => r.data);
  },

  update(id: string, data: UpdatePromotionDto) {
    return api.patch(`/promotions/${id}`, data).then((r) => r.data);
  },

  deactivate(id: string) {
    return api.patch(`/promotions/${id}/deactivate`).then((r) => r.data);
  },
};
