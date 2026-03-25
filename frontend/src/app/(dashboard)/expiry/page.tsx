'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useBatches, useExpiringBatches, useExpiredBatches, useCreateBatch } from '@/hooks/use-batches';
import { formatDate, formatNumber } from '@/lib/utils';

const schema = z.object({
  productId: z.string().min(1, 'Chọn sản phẩm'),
  batchNumber: z.string().min(1, 'Số lô không được để trống'),
  quantity: z.coerce.number().min(1, 'Số lượng phải > 0'),
  expiryDate: z.string().min(1, 'Chọn ngày hết hạn'),
  note: z.string().optional(),
});
type FormValues = z.infer<typeof schema>;

function daysUntil(dateStr: string): number {
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function ExpiryBadge({ days }: { days: number }) {
  if (days < 0) return <Badge variant="destructive">Đã hết hạn</Badge>;
  if (days <= 30) return <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">{days} ngày</Badge>;
  if (days <= 90) return <Badge className="bg-yellow-100 text-yellow-700 hover:bg-yellow-100">{days} ngày</Badge>;
  return <Badge className="bg-green-100 text-green-700 hover:bg-green-100">{days} ngày</Badge>;
}

function RowClass(days: number) {
  if (days < 0) return 'bg-red-50';
  if (days <= 30) return 'bg-orange-50';
  if (days <= 90) return 'bg-yellow-50';
  return '';
}

function BatchTable({ items, loading }: { items: any[]; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th className="pb-3 pr-4 font-medium">Sản phẩm</th>
            <th className="pb-3 pr-4 font-medium">Số lô</th>
            <th className="pb-3 pr-4 font-medium text-right">Số lượng</th>
            <th className="pb-3 pr-4 font-medium">Hạn sử dụng</th>
            <th className="pb-3 font-medium">Trạng thái</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {items.length === 0 ? (
            <tr>
              <td colSpan={5} className="py-8 text-center text-muted-foreground">
                Không có dữ liệu
              </td>
            </tr>
          ) : (
            items.map((b: any) => {
              const days = b.expiryDate ? daysUntil(b.expiryDate) : 9999;
              return (
                <tr key={b.id} className={`hover:bg-muted ${RowClass(days)}`}>
                  <td className="py-3 pr-4 font-medium">{b.product?.name ?? b.productName ?? '—'}</td>
                  <td className="py-3 pr-4 font-mono text-xs text-foreground">{b.batchNumber}</td>
                  <td className="py-3 pr-4 text-right">{formatNumber(b.quantity)}</td>
                  <td className="py-3 pr-4 text-foreground">
                    {b.expiryDate ? formatDate(b.expiryDate) : '—'}
                  </td>
                  <td className="py-3">
                    {b.expiryDate ? <ExpiryBadge days={days} /> : <Badge variant="outline">—</Badge>}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function ExpiryPage() {
  const [addOpen, setAddOpen] = useState(false);

  const { data: allData, isLoading: allLoading } = useBatches();
  const { data: expiringData, isLoading: expiringLoading } = useExpiringBatches(30);
  const { data: expiredData, isLoading: expiredLoading } = useExpiredBatches();
  const createBatch = useCreateBatch();

  const allBatches = allData?.data?.data ?? allData?.data ?? [];
  const expiringBatches = expiringData?.data?.data ?? expiringData?.data ?? [];
  const expiredBatches = expiredData?.data?.data ?? expiredData?.data ?? [];

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { quantity: 1 },
  });

  const onSubmit = async (values: FormValues) => {
    try {
      await createBatch.mutateAsync(values);
      toast.success('Thêm lô hàng thành công!');
      setAddOpen(false);
      reset();
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Hạn sử dụng</h1>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Thêm lô hàng
        </Button>
      </div>

      <Tabs defaultValue="expiring">
        <TabsList>
          <TabsTrigger value="expiring">
            Sắp hết hạn
            {(Array.isArray(expiringBatches) ? expiringBatches : []).length > 0 && (
              <span className="ml-1.5 bg-orange-500 text-white text-xs rounded-full px-1.5 py-0.5">
                {(Array.isArray(expiringBatches) ? expiringBatches : []).length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="expired">
            Đã hết hạn
            {(Array.isArray(expiredBatches) ? expiredBatches : []).length > 0 && (
              <span className="ml-1.5 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                {(Array.isArray(expiredBatches) ? expiredBatches : []).length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="all">Tất cả lô hàng</TabsTrigger>
        </TabsList>

        <TabsContent value="expiring">
          <Card>
            <CardHeader className="pb-2" />
            <CardContent>
              <BatchTable
                items={Array.isArray(expiringBatches) ? expiringBatches : []}
                loading={expiringLoading}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expired">
          <Card>
            <CardHeader className="pb-2" />
            <CardContent>
              <BatchTable
                items={Array.isArray(expiredBatches) ? expiredBatches : []}
                loading={expiredLoading}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="all">
          <Card>
            <CardHeader className="pb-2" />
            <CardContent>
              <BatchTable
                items={Array.isArray(allBatches) ? allBatches : []}
                loading={allLoading}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm lô hàng</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label>Mã sản phẩm *</Label>
              <Input {...register('productId')} placeholder="ID sản phẩm" />
              {errors.productId && <p className="text-sm text-red-500">{errors.productId.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Số lô *</Label>
                <Input {...register('batchNumber')} placeholder="VD: LOT-2024-001" />
                {errors.batchNumber && <p className="text-sm text-red-500">{errors.batchNumber.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Số lượng *</Label>
                <Input type="number" min={1} {...register('quantity')} />
                {errors.quantity && <p className="text-sm text-red-500">{errors.quantity.message}</p>}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Ngày hết hạn *</Label>
              <Input type="date" {...register('expiryDate')} />
              {errors.expiryDate && <p className="text-sm text-red-500">{errors.expiryDate.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>Ghi chú</Label>
              <Textarea rows={2} {...register('note')} placeholder="Ghi chú (tuỳ chọn)" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={createBatch.isPending}>
                {createBatch.isPending ? 'Đang thêm...' : 'Thêm lô hàng'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
