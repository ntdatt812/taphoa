import { useQuery } from '@tanstack/react-query';
import { reportsService, ReportDateParams } from '@/services/reports.service';

export function useRevenue(params?: ReportDateParams) {
  return useQuery({
    queryKey: ['reports', 'revenue', params],
    queryFn: () => reportsService.getRevenue(params),
  });
}

export function useProfit(params?: ReportDateParams) {
  return useQuery({
    queryKey: ['reports', 'profit', params],
    queryFn: () => reportsService.getProfit(params),
  });
}

export function useTopProducts(params?: ReportDateParams & { limit?: number }) {
  return useQuery({
    queryKey: ['reports', 'top-products', params],
    queryFn: () => reportsService.getTopProducts(params),
  });
}

export function useInventoryValueReport() {
  return useQuery({
    queryKey: ['reports', 'inventory-value'],
    queryFn: () => reportsService.getInventoryValue(),
  });
}

export function useDebtSummaryReport() {
  return useQuery({
    queryKey: ['reports', 'debt-summary'],
    queryFn: () => reportsService.getDebtSummary(),
  });
}

export function useCashflow(params?: ReportDateParams) {
  return useQuery({
    queryKey: ['reports', 'cashflow', params],
    queryFn: () => reportsService.getCashflow(params),
  });
}

export function useDailySummary(params?: { fromDate?: string; toDate?: string }) {
  return useQuery({
    queryKey: ['reports', 'daily-summary', params],
    queryFn: () => reportsService.getDailySummary(params),
  });
}
