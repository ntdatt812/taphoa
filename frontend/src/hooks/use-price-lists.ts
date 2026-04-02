import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  priceListsService,
  CreatePriceListDto,
  UpdatePriceListDto,
  UpsertPriceDto,
} from '@/services/price-lists.service';

export function usePriceLists(params?: any) {
  return useQuery({
    queryKey: ['price-lists', params],
    queryFn: () => priceListsService.getAll(params),
  });
}

export function usePriceList(id: string) {
  return useQuery({
    queryKey: ['price-lists', id],
    queryFn: () => priceListsService.getById(id),
    enabled: !!id,
  });
}

export function useCreatePriceList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePriceListDto) => priceListsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['price-lists'] }),
  });
}

export function useUpdatePriceList() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePriceListDto }) =>
      priceListsService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['price-lists'] }),
  });
}

export function useUpsertPrice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpsertPriceDto }) =>
      priceListsService.upsertPrice(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['price-lists', id] });
      qc.invalidateQueries({ queryKey: ['price-lists'] });
    },
  });
}

export function useBulkUpdatePrices() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, prices }: { id: string; prices: UpsertPriceDto[] }) =>
      priceListsService.bulkUpdatePrices(id, prices),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['price-lists', id] });
      qc.invalidateQueries({ queryKey: ['price-lists'] });
    },
  });
}
