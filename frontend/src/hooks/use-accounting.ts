import { useQuery } from '@tanstack/react-query';
import { accountingService, AccountingParams } from '@/services/accounting.service';

export function useSalesJournal(params?: AccountingParams) {
  return useQuery({
    queryKey: ['accounting', 'sales-journal', params],
    queryFn: () => accountingService.getSalesJournal(params),
  });
}

export function usePurchaseJournal(params?: AccountingParams) {
  return useQuery({
    queryKey: ['accounting', 'purchase-journal', params],
    queryFn: () => accountingService.getPurchaseJournal(params),
  });
}

export function useDebtAging(params?: AccountingParams) {
  return useQuery({
    queryKey: ['accounting', 'debt-aging', params],
    queryFn: () => accountingService.getDebtAging(params),
  });
}
