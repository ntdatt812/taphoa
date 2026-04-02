import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  salesService,
  SalesParams,
  CreateSaleDto,
  ReturnSaleDto,
  PartialReturnDto,
} from '@/services/sales.service';
import { PaginationParams } from '@/types';

export function useSales(params?: SalesParams, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['sales', params],
    queryFn: () => salesService.getAll(params),
    refetchInterval: options?.refetchInterval,
  });
}

export function useSale(id: string) {
  return useQuery({
    queryKey: ['sales', id],
    queryFn: () => salesService.getById(id),
    enabled: !!id,
  });
}

export function useSalesToday(params?: PaginationParams, options?: { refetchInterval?: number }) {
  return useQuery({
    queryKey: ['sales', 'today', params],
    queryFn: () => salesService.getToday(params),
    refetchInterval: options?.refetchInterval,
  });
}

export function useCreateSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSaleDto) => salesService.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['customers'] });
      qc.invalidateQueries({ queryKey: ['debts'] });
      qc.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useReturnSale() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: ReturnSaleDto }) =>
      salesService.returnSale(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['sales', id] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
      qc.invalidateQueries({ queryKey: ['debts'] });
    },
  });
}

export function usePartialReturn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PartialReturnDto }) =>
      salesService.partialReturn(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['sales', id] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['inventory'] });
    },
  });
}
