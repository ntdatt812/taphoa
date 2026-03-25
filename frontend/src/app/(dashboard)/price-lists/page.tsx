'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { usePriceLists, useCreatePriceList, useUpsertPrice } from '@/hooks/use-price-lists';
import { formatCurrency } from '@/lib/utils';

const groupSchema = z.object({
  name: z.string().min(1, 'Tên không được để trống'),
  customerGroup: z.string().min(1, 'Nhóm khách hàng không được để trống'),
  description: z.string().optional(),
});
type GroupForm = z.infer<typeof groupSchema>;

export default function PriceListsPage() {
  const [addGroupOpen, setAddGroupOpen] = useState(false);
  const [editingPrice, setEditingPrice] = useState<{ listId: string; productId: string; price: string } | null>(null);

  const { data, isLoading } = usePriceLists();
  const createPriceList = useCreatePriceList();
  const upsertPrice = useUpsertPrice();

  const priceLists: any[] = data?.data?.data ?? data?.data ?? [];

  const { register, handleSubmit, reset, formState: { errors } } = useForm<GroupForm>({
    resolver: zodResolver(groupSchema),
  });

  const onCreateGroup = async (values: GroupForm) => {
    try {
      await createPriceList.mutateAsync(values);
      toast.success('Tạo nhóm giá thành công!');
      setAddGroupOpen(false);
      reset();
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleSavePrice = async (listId: string, productId: string, price: string) => {
    const numPrice = parseFloat(price);
    if (isNaN(numPrice) || numPrice < 0) {
      toast.error('Giá không hợp lệ');
      return;
    }
    try {
      await upsertPrice.mutateAsync({ id: listId, data: { productId, price: numPrice } });
      toast.success('Cập nhật giá thành công!');
      setEditingPrice(null);
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Bảng giá</h1>
        <Button onClick={() => setAddGroupOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Thêm nhóm
        </Button>
      </div>

      {isLoading ? (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      ) : priceLists.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground py-12">
            Chưa có bảng giá nào. Thêm nhóm khách hàng để bắt đầu.
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue={priceLists[0]?.id ?? ''}>
          <TabsList className="mb-4">
            {priceLists.map((pl: any) => (
              <TabsTrigger key={pl.id} value={pl.id}>
                {pl.name ?? pl.customerGroup}
              </TabsTrigger>
            ))}
          </TabsList>

          {priceLists.map((pl: any) => {
            const items: any[] = pl.prices ?? pl.items ?? [];
            return (
              <TabsContent key={pl.id} value={pl.id}>
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">
                      {pl.name} — {pl.customerGroup}
                      {pl.description && (
                        <span className="ml-2 text-sm font-normal text-muted-foreground">{pl.description}</span>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th className="pb-3 pr-4 font-medium">Sản phẩm</th>
                            <th className="pb-3 pr-4 font-medium">SKU</th>
                            <th className="pb-3 pr-4 font-medium text-right">Giá bán lẻ</th>
                            <th className="pb-3 font-medium text-right">Giá nhóm</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {items.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-8 text-center text-muted-foreground">
                                Chưa có sản phẩm nào trong bảng giá này
                              </td>
                            </tr>
                          ) : (
                            items.map((item: any) => {
                              const productId = item.productId ?? item.product?.id;
                              const isEditing =
                                editingPrice?.listId === pl.id &&
                                editingPrice?.productId === productId;
                              return (
                                <tr key={productId} className="hover:bg-muted">
                                  <td className="py-3 pr-4 font-medium">
                                    {item.product?.name ?? item.productName ?? '—'}
                                  </td>
                                  <td className="py-3 pr-4 font-mono text-xs text-muted-foreground">
                                    {item.product?.sku ?? item.sku ?? '—'}
                                  </td>
                                  <td className="py-3 pr-4 text-right text-muted-foreground">
                                    {formatCurrency(item.product?.sellingPrice ?? item.retailPrice ?? 0)}
                                  </td>
                                  <td className="py-3 text-right">
                                    {isEditing ? (
                                      <div className="flex items-center justify-end gap-2">
                                        <Input
                                          type="number"
                                          className="w-32 h-7 text-sm text-right"
                                          value={editingPrice?.price ?? ''}
                                          onChange={(e) =>
                                            setEditingPrice(editingPrice ? { ...editingPrice, price: e.target.value } : null)
                                          }
                                          min={0}
                                        />
                                        <Button
                                          size="icon"
                                          className="h-7 w-7"
                                          onClick={() =>
                                            handleSavePrice(pl.id, productId, editingPrice?.price ?? '0')
                                          }
                                          disabled={upsertPrice.isPending}
                                        >
                                          <Save className="w-3 h-3" />
                                        </Button>
                                        <Button
                                          size="icon"
                                          variant="ghost"
                                          className="h-7 w-7"
                                          onClick={() => setEditingPrice(null)}
                                        >
                                          ✕
                                        </Button>
                                      </div>
                                    ) : (
                                      <button
                                        className="font-medium text-blue-600 hover:underline cursor-pointer"
                                        onClick={() =>
                                          setEditingPrice({
                                            listId: pl.id,
                                            productId,
                                            price: String(item.price ?? 0),
                                          })
                                        }
                                      >
                                        {formatCurrency(item.price ?? 0)}
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      <Dialog open={addGroupOpen} onOpenChange={setAddGroupOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm nhóm giá</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onCreateGroup)} className="space-y-4">
            <div className="space-y-2">
              <Label>Tên bảng giá *</Label>
              <Input {...register('name')} placeholder="VD: Giá sỉ" />
              {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Nhóm khách hàng *</Label>
              <Input {...register('customerGroup')} placeholder="VD: WHOLESALE" />
              {errors.customerGroup && (
                <p className="text-sm text-red-500">{errors.customerGroup.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Mô tả</Label>
              <Input {...register('description')} placeholder="Mô tả (tuỳ chọn)" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddGroupOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={createPriceList.isPending}>
                Tạo nhóm
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
