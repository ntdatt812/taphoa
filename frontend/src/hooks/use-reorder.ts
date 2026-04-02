import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reorderService, GeneratePODto } from '@/services/reorder.service';

export function useReorderSuggestions() {
  return useQuery({
    queryKey: ['reorder-suggestions'],
    queryFn: () => reorderService.getSuggestions(),
  });
}

export function useGeneratePO() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: GeneratePODto) => reorderService.generatePO(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase-orders'] });
      qc.invalidateQueries({ queryKey: ['reorder-suggestions'] });
    },
  });
}
