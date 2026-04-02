import api from '@/lib/api';

export interface JournalEntry {
  date: string;
  code: string;
  description: string;
  debit_account: string;
  credit_account: string;
  amount: number;
}

export interface DebtAgingGroup {
  name: string;
  code: string;
  type: 'customer' | 'supplier';
  total: number;
  current: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  daysOver90: number;
}

export interface AccountingParams {
  dateFrom?: string;
  dateTo?: string;
}

export const accountingService = {
  getSalesJournal(params?: AccountingParams) {
    return api
      .get<JournalEntry[]>('/accounting/sales-journal', { params })
      .then((r) => r.data);
  },

  getPurchaseJournal(params?: AccountingParams) {
    return api
      .get<JournalEntry[]>('/accounting/purchase-journal', { params })
      .then((r) => r.data);
  },

  getDebtAging(params?: AccountingParams) {
    return api
      .get<DebtAgingGroup[]>('/accounting/debt-aging', { params })
      .then((r) => r.data);
  },
};
