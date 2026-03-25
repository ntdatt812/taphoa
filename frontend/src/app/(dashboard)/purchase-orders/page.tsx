'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { usePurchaseOrders, useConfirmPO, useCancelPO } from '@/hooks/use-purchase-orders';
import { useSuppliers } from '@/hooks/use-suppliers';
import { PurchaseOrder } from '@/types';
import { formatCurrency, formatDate } from '@/lib/utils';

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  DRAFT: { label: 'Nháp', className: 'bg-muted text-foreground' },
  CONFIRMED: { label: 'Đã xác nhận', className: 'bg-blue-100 text-blue-700' },
  RECEIVED: { label: 'Đã nhận hàng', className: 'bg-green-100 text-green-700' },
  CANCELLED: { label: 'Đã huỷ', className: 'bg-red-100 text-red-700' },
};

export default function PurchaseOrdersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [page, setPage] = useState(1);
  const [confirmDialog, setConfirmDialog] = useState<{ id: string; action: 'confirm' | 'cancel' } | null>(null);

  const { data, isLoading } = usePurchaseOrders({
    search: search || undefined,
    status: status || undefined,
    supplierId: supplierId || undefined,
    page,
    limit: 20,
  });

  const { data: suppData } = useSuppliers({ limit: 100 });
  const confirmPO = useConfirmPO();
  const cancelPO = useCancelPO();

  const orders = data?.data?.data ?? [];
  const meta = data?.data?.meta;
  const suppliers = suppData?.data?.data ?? [];

  const handleAction = async () => {
    if (!confirmDialog) return;
    try {
      if (confirmDialog.action === 'confirm') {
        await confirmPO.mutateAsync(confirmDialog.id);
        toast.success('Đã xác nhận đơn nhập hàng');
      } else {
        await cancelPO.mutateAsync(confirmDialog.id);
        toast.success('Đã huỷ đơn nhập hàng');
      }
    } catch {
      toast.error('Có lỗi xảy ra');
    } finally {
      setConfirmDialog(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Đơn nhập hàng</h1>
        <Link href="/purchase-orders/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Thêm mới
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <Input
              placeholder="Tìm mã đơn..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="flex-1 min-w-[180px]"
            />
            <Select value={status} onValueChange={(v) => { setStatus(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="DRAFT">Nháp</SelectItem>
                <SelectItem value="CONFIRMED">Đã xác nhận</SelectItem>
                <SelectItem value="RECEIVED">Đã nhận hàng</SelectItem>
                <SelectItem value="CANCELLED">Đã huỷ</SelectItem>
              </SelectContent>
            </Select>
            <Select value={supplierId} onValueChange={(v) => { setSupplierId(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Nhà cung cấp" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả NCC</SelectItem>
                {suppliers.map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Mã PO</th>
                    <th className="pb-3 pr-4 font-medium">Nhà cung cấp</th>
                    <th className="pb-3 pr-4 font-medium">Ngày</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tổng tiền</th>
                    <th className="pb-3 pr-4 font-medium text-right">Đã trả</th>
                    <th className="pb-3 pr-4 font-medium text-right">Còn nợ</th>
                    <th className="pb-3 pr-4 font-medium">Trạng thái</th>
                    <th className="pb-3 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">Không có đơn nhập hàng nào</td>
                    </tr>
                  ) : orders.map((po: PurchaseOrder) => {
                    const statusInfo = STATUS_MAP[po.status] ?? { label: po.status, className: 'bg-muted text-foreground' };
                    return (
                      <tr key={po.id} className="hover:bg-muted">
                        <td className="py-3 pr-4 font-mono text-xs font-medium">{po.code}</td>
                        <td className="py-3 pr-4">{po.supplier?.name ?? '—'}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{formatDate(po.orderDate)}</td>
                        <td className="py-3 pr-4 text-right font-medium">{formatCurrency(po.totalAmount)}</td>
                        <td className="py-3 pr-4 text-right text-green-600">{formatCurrency(po.paidAmount)}</td>
                        <td className="py-3 pr-4 text-right text-red-600">{formatCurrency(po.debtAmount)}</td>
                        <td className="py-3 pr-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.className}`}>
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Link href={`/purchase-orders/${po.id}`}>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Eye className="w-3.5 h-3.5" />
                              </Button>
                            </Link>
                            {po.status === 'DRAFT' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 text-blue-600 hover:text-blue-700"
                                onClick={() => setConfirmDialog({ id: po.id, action: 'confirm' })}
                              >
                                Xác nhận
                              </Button>
                            )}
                            {(po.status === 'DRAFT' || po.status === 'CONFIRMED') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 text-red-600 hover:text-red-700"
                                onClick={() => setConfirmDialog({ id: po.id, action: 'cancel' })}
                              >
                                Huỷ
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Tổng {meta.total} đơn</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trước</Button>
                <span className="flex items-center text-sm px-2">{page} / {meta.totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Sau</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!confirmDialog} onOpenChange={() => setConfirmDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirmDialog?.action === 'confirm' ? 'Xác nhận đơn nhập hàng?' : 'Huỷ đơn nhập hàng?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDialog?.action === 'confirm'
                ? 'Đơn hàng sẽ chuyển sang trạng thái Đã xác nhận.'
                : 'Đơn hàng sẽ bị huỷ và không thể khôi phục.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ bỏ</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              className={confirmDialog?.action === 'cancel' ? 'bg-red-600 hover:bg-red-700' : ''}
            >
              Xác nhận
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
