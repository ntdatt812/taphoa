import { useQuery } from '@tanstack/react-query';
import { debtsService, DebtsParams } from '@/services/debts.service';

export function useDebtSummary() {
  return useQuery({
    queryKey: ['debts', 'summary'],
    queryFn: () => debtsService.getSummary(),
  });
}

export function useCustomerDebts(params?: DebtsParams) {
  return useQuery({
    queryKey: ['debts', 'customers', params],
    queryFn: () => debtsService.getCustomerDebts(params),
  });
}

export function useSupplierDebts(params?: DebtsParams) {
  return useQuery({
    queryKey: ['debts', 'suppliers', params],
    queryFn: () => debtsService.getSupplierDebts(params),
  });
}
