import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';

interface PriceHistoryEntry {
  id: string;
  oldPrice: number;
  newPrice: number;
  changedAt: string;
  user: { id: string; fullName: string };
}

export function usePriceHistory(productId: string, unitId: string) {
  return useQuery({
    queryKey: ['price-history', productId, unitId],
    queryFn: () =>
      api.get<{ success: boolean; data: PriceHistoryEntry[] }>(
        `/products/${productId}/units/${unitId}/price-history`
      ).then(r => r.data),
    enabled: !!productId && !!unitId,
  });
}
