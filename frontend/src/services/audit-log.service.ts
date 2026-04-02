import api from '@/lib/api';

export const auditLogService = {
  getAll(params?: any) {
    return api.get('/audit-logs', { params }).then((r) => r.data);
  },
};
