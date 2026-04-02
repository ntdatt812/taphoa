import api from '@/lib/api';

export interface CreatePriceListDto {
  name: string;
  customerGroup: string;
  description?: string;
}

export interface UpdatePriceListDto extends Partial<CreatePriceListDto> {}

export interface UpsertPriceDto {
  productId: string;
  price: number;
}

export const priceListsService = {
  getAll(params?: any) {
    return api.get('/price-lists', { params }).then((r) => r.data);
  },

  getById(id: string) {
    return api.get(`/price-lists/${id}`).then((r) => r.data);
  },

  create(data: CreatePriceListDto) {
    return api.post('/price-lists', data).then((r) => r.data);
  },

  update(id: string, data: UpdatePriceListDto) {
    return api.patch(`/price-lists/${id}`, data).then((r) => r.data);
  },

  upsertPrice(id: string, data: UpsertPriceDto) {
    return api.put(`/price-lists/${id}/prices`, data).then((r) => r.data);
  },

  bulkUpdatePrices(id: string, prices: UpsertPriceDto[]) {
    return api.put(`/price-lists/${id}/prices/bulk`, { prices }).then((r) => r.data);
  },
};
