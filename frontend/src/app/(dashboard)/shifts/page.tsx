'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Clock, DollarSign, ShoppingCart, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useCurrentShift, useShifts, useOpenShift, useCloseShift } from '@/hooks/use-shifts';
import { formatCurrency, formatDateTime } from '@/lib/utils';

const openSchema = z.object({
  openingCash: z.coerce.number().min(0, 'Số tiền không hợp lệ'),
});
type OpenForm = z.infer<typeof openSchema>;

const closeSchema = z.object({
  closingCash: z.coerce.number().min(0, 'Số tiền không hợp lệ'),
  note: z.string().optional(),
});
type CloseForm = z.infer<typeof closeSchema>;

export default function ShiftsPage() {
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);

  const { data: currentData, isLoading: currentLoading } = useCurrentShift();
  const { data: shiftsData, isLoading: shiftsLoading } = useShifts({ limit: 20 });
  const openShift = useOpenShift();
  const closeShift = useCloseShift();

  const currentShift = currentData?.data ?? null;
  const shifts = shiftsData?.data?.data ?? shiftsData?.data ?? [];

  const openForm = useForm<OpenForm>({
    resolver: zodResolver(openSchema),
    defaultValues: { openingCash: 0 },
  });

  const closeForm = useForm<CloseForm>({
    resolver: zodResolver(closeSchema),
    defaultValues: { closingCash: 0, note: '' },
  });

  const onOpen = async (values: OpenForm) => {
    try {
      await openShift.mutateAsync(values);
      toast.success('Mở ca thành công!');
      openForm.reset();
    } catch {
      toast.error('Có lỗi xảy ra khi mở ca');
    }
  };

  const onClose = async (values: CloseForm) => {
    if (!currentShift) return;
    try {
      await closeShift.mutateAsync({ id: currentShift.id, data: values });
      toast.success('Đóng ca thành công!');
      setCloseDialogOpen(false);
      closeForm.reset();
    } catch {
      toast.error('Có lỗi xảy ra khi đóng ca');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Quản lý ca</h1>
      </div>

      {currentLoading ? (
        <Card>
          <CardContent className="pt-6">
            <Skeleton className="h-24 w-full" />
          </CardContent>
        </Card>
      ) : currentShift ? (
        <Card className="border-green-200 bg-green-50">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-green-800 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Ca đang mở
              </CardTitle>
              <Button variant="destructive" onClick={() => setCloseDialogOpen(true)}>
                <X className="w-4 h-4 mr-2" />
                Đóng ca
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Giờ mở ca</p>
                <p className="font-semibold text-foreground">{formatDateTime(currentShift.openedAt)}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Số đơn hàng</p>
                <p className="font-semibold text-foreground flex items-center gap-1">
                  <ShoppingCart className="w-4 h-4 text-muted-foreground" />
                  {currentShift.salesCount ?? 0}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Tổng doanh thu</p>
                <p className="font-semibold text-green-700 flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  {formatCurrency(currentShift.totalSales ?? 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Mở ca mới
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={openForm.handleSubmit(onOpen)} className="space-y-4 max-w-sm">
              <div className="space-y-2">
                <Label>Tiền mặt đầu ca (VND)</Label>
                <Input
                  type="number"
                  min={0}
                  placeholder="0"
                  {...openForm.register('openingCash')}
                />
                {openForm.formState.errors.openingCash && (
                  <p className="text-sm text-red-500">{openForm.formState.errors.openingCash.message}</p>
                )}
              </div>
              <Button type="submit" disabled={openShift.isPending}>
                {openShift.isPending ? 'Đang mở...' : 'Mở ca'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Lịch sử ca làm việc</CardTitle>
        </CardHeader>
        <CardContent>
          {shiftsLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Ngày</th>
                    <th className="pb-3 pr-4 font-medium">Thu ngân</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tiền đầu ca</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tiền cuối ca</th>
                    <th className="pb-3 pr-4 font-medium text-right">Chênh lệch</th>
                    <th className="pb-3 pr-4 font-medium text-right">Doanh thu</th>
                    <th className="pb-3 font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(Array.isArray(shifts) ? shifts : []).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        Chưa có ca làm việc nào
                      </td>
                    </tr>
                  ) : (
                    (Array.isArray(shifts) ? shifts : []).map((s: any) => {
                      const diff = (s.closingCash ?? 0) - (s.openingCash ?? 0);
                      return (
                        <tr key={s.id} className="hover:bg-muted">
                          <td className="py-3 pr-4 text-foreground">{formatDateTime(s.openedAt)}</td>
                          <td className="py-3 pr-4 font-medium">{s.cashier?.name ?? s.user?.name ?? '—'}</td>
                          <td className="py-3 pr-4 text-right text-muted-foreground">{formatCurrency(s.openingCash ?? 0)}</td>
                          <td className="py-3 pr-4 text-right text-muted-foreground">
                            {s.closingCash != null ? formatCurrency(s.closingCash) : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right">
                            {s.closingCash != null ? (
                              <span className={diff >= 0 ? 'text-green-600' : 'text-red-600'}>
                                {diff >= 0 ? '+' : ''}{formatCurrency(diff)}
                              </span>
                            ) : '—'}
                          </td>
                          <td className="py-3 pr-4 text-right font-medium">{formatCurrency(s.totalSales ?? 0)}</td>
                          <td className="py-3">
                            {s.status === 'OPEN' || s.closedAt == null ? (
                              <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Đang mở</Badge>
                            ) : (
                              <Badge className="bg-muted text-foreground hover:bg-muted">Đã đóng</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Đóng ca làm việc</DialogTitle>
          </DialogHeader>
          <form onSubmit={closeForm.handleSubmit(onClose)} className="space-y-4">
            <div className="space-y-2">
              <Label>Tiền mặt cuối ca (VND)</Label>
              <Input
                type="number"
                min={0}
                placeholder="0"
                {...closeForm.register('closingCash')}
              />
              {closeForm.formState.errors.closingCash && (
                <p className="text-sm text-red-500">{closeForm.formState.errors.closingCash.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Ghi chú</Label>
              <Textarea rows={2} placeholder="Ghi chú (tuỳ chọn)" {...closeForm.register('note')} />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCloseDialogOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" variant="destructive" disabled={closeShift.isPending}>
                {closeShift.isPending ? 'Đang đóng...' : 'Xác nhận đóng ca'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
