import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { loyaltyService, AdjustPointsDto, RedeemPointsDto } from '@/services/loyalty.service';

export function useCustomerLoyalty(customerId: string) {
  return useQuery({
    queryKey: ['loyalty', customerId],
    queryFn: () => loyaltyService.getCustomerPoints(customerId),
    enabled: !!customerId,
  });
}

export function useLoyaltyTransactions(customerId: string, params?: any) {
  return useQuery({
    queryKey: ['loyalty', customerId, 'transactions', params],
    queryFn: () => loyaltyService.getTransactions(customerId, params),
    enabled: !!customerId,
  });
}

export function useAdjustPoints() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: AdjustPointsDto) => loyaltyService.adjustPoints(data),
    onSuccess: (_, { customerId }) => {
      qc.invalidateQueries({ queryKey: ['loyalty', customerId] });
    },
  });
}

export function useRedeemPoints() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: RedeemPointsDto) => loyaltyService.redeemPoints(data),
    onSuccess: (_, { customerId }) => {
      qc.invalidateQueries({ queryKey: ['loyalty', customerId] });
    },
  });
}
