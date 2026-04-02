import { useQuery } from '@tanstack/react-query';
import { reportsService, ReportDateParams } from '@/services/reports.service';

export function useRevenue(params?: ReportDateParams, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['reports', 'revenue', params],
    queryFn: () => reportsService.getRevenue(params),
    refetchInterval: options?.refetchInterval,
  });
}

export function useProfit(params?: ReportDateParams) {
  return useQuery({
    queryKey: ['reports', 'profit', params],
    queryFn: () => reportsService.getProfit(params),
  });
}

export function useTopProducts(params?: ReportDateParams & { limit?: number }, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['reports', 'top-products', params],
    queryFn: () => reportsService.getTopProducts(params),
    refetchInterval: options?.refetchInterval,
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

export function useEmployeePerformance(params?: { dateFrom?: string; dateTo?: string }) {
  return useQuery({
    queryKey: ['reports', 'employee-performance', params],
    queryFn: () => reportsService.getEmployeePerformance(params),
  });
}
