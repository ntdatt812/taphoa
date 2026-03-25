import api from '@/lib/api';
import { ApiResponse } from '@/types';

export interface AppSettings {
  storeName: string;
  address?: string;
  phone?: string;
  email?: string;
  currency: string;
  taxRate?: number;
  allowDebt: boolean;
  defaultDebtLimit: number;
  receiptFooter?: string;
  logoUrl?: string;
  taxCode?: string;
}

export const settingsService = {
  get() {
    return api.get<ApiResponse<AppSettings>>('/settings').then((r) => r.data);
  },

  update(data: Partial<AppSettings>) {
    return api.patch<ApiResponse<AppSettings>>('/settings', data).then((r) => r.data);
  },
};
