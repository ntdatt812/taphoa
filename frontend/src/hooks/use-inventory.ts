import { useQuery } from '@tanstack/react-query';
import { inventoryService, InventoryParams } from '@/services/inventory.service';
import { PaginationParams } from '@/types';

export function useInventory(params?: InventoryParams) {
  return useQuery({
    queryKey: ['inventory', params],
    queryFn: () => inventoryService.getAll(params),
  });
}

export function useProductInventory(productId: string) {
  return useQuery({
    queryKey: ['inventory', 'product', productId],
    queryFn: () => inventoryService.getByProductId(productId),
    enabled: !!productId,
  });
}

export function useInventoryTransactions(
  params?: PaginationParams & { productId?: string; referenceType?: string },
) {
  return useQuery({
    queryKey: ['inventory', 'transactions', params],
    queryFn: () => inventoryService.getTransactions(params),
  });
}

export function useLowStock(params?: PaginationParams, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['inventory', 'low-stock', params],
    queryFn: () => inventoryService.getLowStock(params),
    refetchInterval: options?.refetchInterval,
  });
}

export function useInventoryValue() {
  return useQuery({
    queryKey: ['inventory', 'value'],
    queryFn: () => inventoryService.getValue(),
  });
}
