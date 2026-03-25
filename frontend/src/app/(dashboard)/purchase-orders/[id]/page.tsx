'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
import { useState } from 'react';
import { usePurchaseOrder, useConfirmPO, useReceivePO, useCancelPO } from '@/hooks/use-purchase-orders';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/lib/utils';

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  DRAFT: { label: 'Nháp', className: 'bg-muted text-foreground' },
  CONFIRMED: { label: 'Đã xác nhận', className: 'bg-blue-100 text-blue-700' },
  RECEIVED: { label: 'Đã nhận hàng', className: 'bg-green-100 text-green-700' },
  CANCELLED: { label: 'Đã huỷ', className: 'bg-red-100 text-red-700' },
};

type ActionType = 'confirm' | 'receive' | 'cancel';

export default function PurchaseOrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = usePurchaseOrder(id);
  const confirmPO = useConfirmPO();
  const receivePO = useReceivePO();
  const cancelPO = useCancelPO();
  const [dialog, setDialog] = useState<ActionType | null>(null);

  const po = data?.data;

  const handleAction = async () => {
    if (!dialog || !po) return;
    try {
      if (dialog === 'confirm') {
        await confirmPO.mutateAsync(po.id);
        toast.success('Đã xác nhận đơn nhập hàng');
      } else if (dialog === 'receive') {
        await receivePO.mutateAsync({ id: po.id });
        toast.success('Đã nhận hàng thành công');
      } else {
        await cancelPO.mutateAsync(po.id);
        toast.success('Đã huỷ đơn nhập hàng');
      }
    } catch {
      toast.error('Có lỗi xảy ra');
    } finally {
      setDialog(null);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!po) return <div className="text-center py-16 text-muted-foreground">Không tìm thấy đơn hàng</div>;

  const statusInfo = STATUS_MAP[po.status] ?? { label: po.status, className: 'bg-muted text-foreground' };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/purchase-orders">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">Chi tiết đơn nhập hàng</h1>
        </div>
        <div className="flex gap-2">
          {po.status === 'DRAFT' && (
            <Button onClick={() => setDialog('confirm')} className="bg-blue-600 hover:bg-blue-700">
              Xác nhận
            </Button>
          )}
          {po.status === 'CONFIRMED' && (
            <Button onClick={() => setDialog('receive')} className="bg-green-600 hover:bg-green-700">
              Nhận hàng
            </Button>
          )}
          {(po.status === 'DRAFT' || po.status === 'CONFIRMED') && (
            <Button variant="outline" className="text-red-600 border-red-300 hover:bg-red-50" onClick={() => setDialog('cancel')}>
              Huỷ đơn
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Thông tin đơn hàng</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Mã đơn</span>
              <span className="font-mono font-bold">{po.code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Nhà cung cấp</span>
              <span className="font-medium">{po.supplier?.name ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ngày đặt</span>
              <span>{formatDate(po.orderDate)}</span>
            </div>
            {po.receivedDate && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Ngày nhận</span>
                <span>{formatDate(po.receivedDate)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Người tạo</span>
              <span>{po.creator?.fullName ?? '—'}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Trạng thái</span>
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.className}`}>
                {statusInfo.label}
              </span>
            </div>
            {po.note && (
              <div className="pt-2 border-t">
                <span className="text-muted-foreground">Ghi chú: </span>{po.note}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Thanh toán</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tổng tiền hàng</span>
              <span className="font-bold text-lg">{formatCurrency(po.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Đã thanh toán</span>
              <span className="font-medium text-green-600">{formatCurrency(po.paidAmount)}</span>
            </div>
            <div className="flex justify-between border-t pt-3">
              <span className="text-muted-foreground">Còn nợ</span>
              <span className="font-bold text-red-600">{formatCurrency(po.debtAmount)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Danh sách sản phẩm</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Sản phẩm</th>
                  <th className="pb-3 pr-4 font-medium">Đơn vị</th>
                  <th className="pb-3 pr-4 font-medium text-right">SL</th>
                  <th className="pb-3 pr-4 font-medium text-right">Đơn giá</th>
                  <th className="pb-3 pr-4 font-medium text-right">SL gốc</th>
                  <th className="pb-3 pr-4 font-medium text-right">Giá gốc</th>
                  <th className="pb-3 font-medium text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(po.items ?? []).map((item: any) => (
                  <tr key={item.id} className="hover:bg-muted">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{item.product?.name ?? '—'}</div>
                      <div className="text-xs text-muted-foreground font-mono">{item.product?.sku}</div>
                    </td>
                    <td className="py-3 pr-4 text-muted-foreground">{item.unitName}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(item.quantity)}</td>
                    <td className="py-3 pr-4 text-right">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-3 pr-4 text-right text-muted-foreground">{formatNumber(item.baseQuantity)}</td>
                    <td className="py-3 pr-4 text-right text-muted-foreground">{formatCurrency(item.baseUnitCost)}</td>
                    <td className="py-3 text-right font-medium">{formatCurrency(item.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t">
                  <td colSpan={6} className="pt-3 text-right font-medium text-foreground">Tổng cộng</td>
                  <td className="pt-3 text-right font-bold">{formatCurrency(po.totalAmount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={!!dialog} onOpenChange={() => setDialog(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {dialog === 'confirm' && 'Xác nhận đơn nhập hàng?'}
              {dialog === 'receive' && 'Xác nhận nhận hàng?'}
              {dialog === 'cancel' && 'Huỷ đơn nhập hàng?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {dialog === 'confirm' && 'Đơn hàng sẽ chuyển sang trạng thái Đã xác nhận.'}
              {dialog === 'receive' && 'Kho sẽ được cập nhật tồn kho sau khi xác nhận nhận hàng.'}
              {dialog === 'cancel' && 'Đơn hàng sẽ bị huỷ. Hành động này không thể hoàn tác.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleAction}
              className={dialog === 'cancel' ? 'bg-red-600 hover:bg-red-700' : ''}
            >
              Xác nhận
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
