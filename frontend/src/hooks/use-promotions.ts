import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  promotionsService,
  CreatePromotionDto,
  UpdatePromotionDto,
} from '@/services/promotions.service';

export function usePromotions(params?: any) {
  return useQuery({
    queryKey: ['promotions', params],
    queryFn: () => promotionsService.getAll(params),
  });
}

export function usePromotion(id: string) {
  return useQuery({
    queryKey: ['promotions', id],
    queryFn: () => promotionsService.getById(id),
    enabled: !!id,
  });
}

export function useCreatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePromotionDto) => promotionsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promotions'] }),
  });
}

export function useUpdatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePromotionDto }) =>
      promotionsService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promotions'] }),
  });
}

export function useDeactivatePromotion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => promotionsService.deactivate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['promotions'] }),
  });
}
