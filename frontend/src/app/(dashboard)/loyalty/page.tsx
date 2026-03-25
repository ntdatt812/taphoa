'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Search, Star, Gift } from 'lucide-react';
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
import { useCustomers } from '@/hooks/use-customers';
import { useCustomerLoyalty, useLoyaltyTransactions, useAdjustPoints, useRedeemPoints } from '@/hooks/use-loyalty';
import { useAuthStore } from '@/stores/auth-store';
import { formatDateTime, formatNumber } from '@/lib/utils';

const adjustSchema = z.object({
  points: z.coerce.number().int('Điểm phải là số nguyên'),
  note: z.string().optional(),
});
type AdjustForm = z.infer<typeof adjustSchema>;

const redeemSchema = z.object({
  points: z.coerce.number().int().min(1, 'Điểm phải > 0'),
  note: z.string().optional(),
});
type RedeemForm = z.infer<typeof redeemSchema>;

export default function LoyaltyPage() {
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [redeemOpen, setRedeemOpen] = useState(false);

  const user = useAuthStore((s) => s.user);
  const isOwner = user?.role === 'OWNER';

  const { data: customersData, isLoading: customersLoading } = useCustomers({
    search: search || undefined,
    limit: 10,
  });

  const { data: loyaltyData, isLoading: loyaltyLoading } = useCustomerLoyalty(selectedCustomerId);
  const { data: txData, isLoading: txLoading } = useLoyaltyTransactions(selectedCustomerId);

  const adjustPoints = useAdjustPoints();
  const redeemPoints = useRedeemPoints();

  const customers = customersData?.data?.data ?? [];
  const loyalty = loyaltyData?.data ?? null;
  const transactions = txData?.data?.data ?? txData?.data ?? [];

  const adjustForm = useForm<AdjustForm>({
    resolver: zodResolver(adjustSchema),
    defaultValues: { points: 0 },
  });

  const redeemForm = useForm<RedeemForm>({
    resolver: zodResolver(redeemSchema),
    defaultValues: { points: 0 },
  });

  const onAdjust = async (values: AdjustForm) => {
    try {
      await adjustPoints.mutateAsync({ customerId: selectedCustomerId, ...values });
      toast.success('Điều chỉnh điểm thành công!');
      setAdjustOpen(false);
      adjustForm.reset();
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  const onRedeem = async (values: RedeemForm) => {
    try {
      await redeemPoints.mutateAsync({ customerId: selectedCustomerId, ...values });
      toast.success('Đổi điểm thành công!');
      setRedeemOpen(false);
      redeemForm.reset();
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Tích điểm</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer search panel */}
        <Card className="lg:col-span-1">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Tìm khách hàng</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Tên, SĐT, mã KH..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            {customersLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-1 max-h-80 overflow-y-auto">
                {customers.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Không tìm thấy khách hàng</p>
                ) : (
                  customers.map((c: any) => (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCustomerId(c.id)}
                      className={`w-full text-left px-3 py-2 rounded-md text-sm transition-colors ${
                        selectedCustomerId === c.id
                          ? 'bg-blue-50 text-blue-700 font-medium'
                          : 'hover:bg-muted text-foreground'
                      }`}
                    >
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-muted-foreground">{c.phone ?? c.code}</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Loyalty detail panel */}
        <div className="lg:col-span-2 space-y-4">
          {!selectedCustomerId ? (
            <Card>
              <CardContent className="pt-6 text-center text-muted-foreground py-16">
                Chọn khách hàng để xem thông tin điểm
              </CardContent>
            </Card>
          ) : loyaltyLoading ? (
            <Card>
              <CardContent className="pt-6">
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ) : (
            <>
              <Card className="border-yellow-200 bg-yellow-50">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-muted-foreground">Điểm tích luỹ hiện tại</p>
                      <p className="text-3xl font-bold text-yellow-700 flex items-center gap-2 mt-1">
                        <Star className="w-6 h-6 fill-yellow-500 text-yellow-500" />
                        {formatNumber(loyalty?.points ?? loyalty?.balance ?? 0)}
                      </p>
                      {loyalty?.tier && (
                        <Badge className="mt-2 bg-yellow-200 text-yellow-800 hover:bg-yellow-200">
                          {loyalty.tier}
                        </Badge>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {isOwner && (
                        <Button variant="outline" size="sm" onClick={() => setAdjustOpen(true)}>
                          Điều chỉnh điểm
                        </Button>
                      )}
                      <Button size="sm" onClick={() => setRedeemOpen(true)}>
                        <Gift className="w-4 h-4 mr-1" />
                        Đổi điểm
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Lịch sử giao dịch điểm</CardTitle>
                </CardHeader>
                <CardContent>
                  {txLoading ? (
                    <div className="space-y-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="h-10 w-full" />
                      ))}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th className="pb-3 pr-4 font-medium">Thời gian</th>
                            <th className="pb-3 pr-4 font-medium">Loại</th>
                            <th className="pb-3 pr-4 font-medium text-right">Điểm</th>
                            <th className="pb-3 font-medium">Ghi chú</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {(Array.isArray(transactions) ? transactions : []).length === 0 ? (
                            <tr>
                              <td colSpan={4} className="py-8 text-center text-muted-foreground">
                                Chưa có giao dịch điểm nào
                              </td>
                            </tr>
                          ) : (
                            (Array.isArray(transactions) ? transactions : []).map((tx: any) => {
                              const isPositive = (tx.points ?? tx.amount ?? 0) > 0;
                              return (
                                <tr key={tx.id} className="hover:bg-muted">
                                  <td className="py-3 pr-4 text-muted-foreground text-xs">
                                    {tx.createdAt ? formatDateTime(tx.createdAt) : '—'}
                                  </td>
                                  <td className="py-3 pr-4">
                                    {tx.type === 'EARN' || isPositive ? (
                                      <Badge className="bg-green-100 text-green-700 hover:bg-green-100">
                                        {tx.type ?? 'Tích điểm'}
                                      </Badge>
                                    ) : (
                                      <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100">
                                        {tx.type ?? 'Đổi điểm'}
                                      </Badge>
                                    )}
                                  </td>
                                  <td className={`py-3 pr-4 text-right font-semibold ${isPositive ? 'text-green-600' : 'text-orange-600'}`}>
                                    {isPositive ? '+' : ''}{formatNumber(tx.points ?? tx.amount ?? 0)}
                                  </td>
                                  <td className="py-3 text-muted-foreground text-xs">{tx.note ?? '—'}</td>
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
            </>
          )}
        </div>
      </div>

      {/* Adjust points dialog */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Điều chỉnh điểm</DialogTitle>
          </DialogHeader>
          <form onSubmit={adjustForm.handleSubmit(onAdjust)} className="space-y-4">
            <div className="space-y-2">
              <Label>Số điểm (+ để thêm, - để trừ)</Label>
              <Input
                type="number"
                {...adjustForm.register('points')}
                placeholder="VD: 100 hoặc -50"
              />
              {adjustForm.formState.errors.points && (
                <p className="text-sm text-red-500">{adjustForm.formState.errors.points.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Lý do</Label>
              <Textarea rows={2} {...adjustForm.register('note')} placeholder="Lý do điều chỉnh" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={adjustPoints.isPending}>
                Xác nhận
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Redeem points dialog */}
      <Dialog open={redeemOpen} onOpenChange={setRedeemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Đổi điểm</DialogTitle>
          </DialogHeader>
          <form onSubmit={redeemForm.handleSubmit(onRedeem)} className="space-y-4">
            <div className="space-y-2">
              <Label>Số điểm muốn đổi *</Label>
              <Input type="number" min={1} {...redeemForm.register('points')} placeholder="0" />
              {redeemForm.formState.errors.points && (
                <p className="text-sm text-red-500">{redeemForm.formState.errors.points.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Ghi chú</Label>
              <Textarea rows={2} {...redeemForm.register('note')} placeholder="Ghi chú (tuỳ chọn)" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRedeemOpen(false)}>
                Huỷ
              </Button>
              <Button type="submit" disabled={redeemPoints.isPending}>
                Xác nhận đổi điểm
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
