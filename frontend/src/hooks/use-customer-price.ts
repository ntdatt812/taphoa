import api from '@/lib/api';

export async function getCustomerPrice(
  customerId: string,
  productUnitId: string,
): Promise<number | null> {
  try {
    const res = await api.get('/price-lists/price', {
      params: { customerId, productUnitId },
    });
    return res.data?.data?.price ?? null;
  } catch {
    return null;
  }
}
