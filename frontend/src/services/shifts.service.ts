import api from '@/lib/api';

export interface OpenShiftDto {
  openingCash: number;
}

export interface CloseShiftDto {
  closingCash: number;
  note?: string;
}

export const shiftsService = {
  getCurrent() {
    return api.get('/shifts/current').then((r) => r.data);
  },

  open(data: OpenShiftDto) {
    return api.post('/shifts/open', data).then((r) => r.data);
  },

  close(id: string, data: CloseShiftDto) {
    return api.post(`/shifts/${id}/close`, data).then((r) => r.data);
  },

  getAll(params?: any) {
    return api.get('/shifts', { params }).then((r) => r.data);
  },
};
