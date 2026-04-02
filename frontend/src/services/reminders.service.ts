import api from '@/lib/api';

export interface OverdueDebt {
  customerId: string;
  customerCode: string;
  name: string;
  phone: string | null;
  currentDebt: number;
  lastPaymentDate: string | null;
  daysSincePayment: number;
}

export interface ReminderMessage extends OverdueDebt {
  message: string;
}

export const remindersService = {
  getOverdue(days = 30) {
    return api
      .get('/reminders/overdue', { params: { days } })
      .then((r) => (Array.isArray(r.data) ? r.data : (r.data?.data ?? [])) as OverdueDebt[]);
  },

  generate(days = 30) {
    return api
      .get('/reminders/generate', { params: { days } })
      .then((r) => (Array.isArray(r.data) ? r.data : (r.data?.data ?? [])) as ReminderMessage[]);
  },

  markReminded(customerId: string) {
    return api
      .post<{ customerId: string; remindedAt: string }>(`/reminders/${customerId}/mark`)
      .then((r) => r.data);
  },
};
