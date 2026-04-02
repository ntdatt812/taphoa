import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { shiftsService, OpenShiftDto, CloseShiftDto } from '@/services/shifts.service';

export function useCurrentShift() {
  return useQuery({
    queryKey: ['shifts', 'current'],
    queryFn: () => shiftsService.getCurrent(),
    retry: false,
  });
}

export function useShifts(params?: any) {
  return useQuery({
    queryKey: ['shifts', params],
    queryFn: () => shiftsService.getAll(params),
  });
}

export function useOpenShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: OpenShiftDto) => shiftsService.open(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shifts'] });
    },
  });
}

export function useCloseShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: CloseShiftDto }) =>
      shiftsService.close(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['shifts'] });
    },
  });
}
