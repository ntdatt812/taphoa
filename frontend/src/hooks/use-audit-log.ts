import { useQuery } from '@tanstack/react-query';
import { auditLogService } from '@/services/audit-log.service';

export function useAuditLog(params?: any) {
  return useQuery({
    queryKey: ['audit-log', params],
    queryFn: () => auditLogService.getAll(params),
  });
}
