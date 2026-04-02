import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { batchesService, CreateBatchDto } from '@/services/batches.service';

export function useBatches(params?: any) {
  return useQuery({
    queryKey: ['batches', params],
    queryFn: () => batchesService.getAll(params),
  });
}

export function useExpiringBatches(days: number = 30) {
  return useQuery({
    queryKey: ['batches', 'expiring', days],
    queryFn: () => batchesService.getExpiring(days),
  });
}

export function useExpiredBatches() {
  return useQuery({
    queryKey: ['batches', 'expired'],
    queryFn: () => batchesService.getExpired(),
  });
}

export function useCreateBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBatchDto) => batchesService.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['batches'] });
    },
  });
}
