import api from '@/lib/api';
import { ApiResponse } from '@/types';

export interface AppSettings {
  shopName: string;
  shopAddress?: string;
  shopPhone?: string;
  shopEmail?: string;
  currency: string;
  taxRate?: number;
  allowDebt: boolean;
  defaultDebtLimit: number;
  receiptFooter?: string;
  logoUrl?: string;
}

export const settingsService = {
  get() {
    return api.get<ApiResponse<AppSettings>>('/settings').then((r) => r.data);
  },

  update(data: Partial<AppSettings>) {
    return api.patch<ApiResponse<AppSettings>>('/settings', data).then((r) => r.data);
  },
};
