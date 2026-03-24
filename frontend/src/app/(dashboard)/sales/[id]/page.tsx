'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import { useSale, useReturnSale } from '@/hooks/use-sales';
import { formatCurrency, formatDateTime, formatNumber } from '@/lib/utils';

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  COMPLETED: { label: 'Hoàn thành', className: 'bg-green-100 text-green-700' },
  RETURNED: { label: 'Trả hàng', className: 'bg-gray-100 text-gray-700' },
  CANCELLED: { label: 'Đã huỷ', className: 'bg-red-100 text-red-700' },
};

const PAYMENT_MAP: Record<string, string> = {
  CASH: 'Tiền mặt',
  TRANSFER: 'Chuyển khoản',
  MIXED: 'Hỗn hợp',
};

export default function SaleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useSale(id);
  const returnSale = useReturnSale();
  const [returnDialog, setReturnDialog] = useState(false);

  const sale = data?.data;

  const handleReturn = async () => {
    if (!sale) return;
    try {
      await returnSale.mutateAsync({ id: sale.id });
      toast.success('Trả hàng thành công');
      setReturnDialog(false);
    } catch {
      toast.error('Có lỗi xảy ra khi trả hàng');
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

  if (!sale) return <div className="text-center py-16 text-gray-500">Không tìm thấy hoá đơn</div>;

  const statusInfo = STATUS_MAP[sale.status] ?? { label: sale.status, className: 'bg-gray-100 text-gray-700' };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/sales">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Chi tiết hoá đơn</h1>
        </div>
        {sale.status === 'COMPLETED' && (
          <Button variant="outline" className="text-orange-600 border-orange-300 hover:bg-orange-50" onClick={() => setReturnDialog(true)}>
            Trả hàng
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Thông tin hoá đơn</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Mã hoá đơn</span>
              <span className="font-mono font-bold">{sale.code}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Khách hàng</span>
              <span className="font-medium">{sale.customer?.name ?? <span className="italic text-gray-400">Khách lẻ</span>}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Ngày bán</span>
              <span>{formatDateTime(sale.soldAt)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Thu ngân</span>
              <span>{sale.creator?.fullName ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Thanh toán</span>
              <span>{PAYMENT_MAP[sale.paymentMethod] ?? sale.paymentMethod}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Trạng thái</span>
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${statusInfo.className}`}>
                {statusInfo.label}
              </span>
            </div>
            {sale.note && (
              <div className="pt-2 border-t text-gray-500">Ghi chú: {sale.note}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Tổng kết</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Tạm tính</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            {sale.discountAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Giảm giá</span>
                <span className="text-red-500">- {formatCurrency(sale.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2">
              <span className="font-medium">Tổng tiền</span>
              <span className="font-bold text-lg">{formatCurrency(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Đã thanh toán</span>
              <span className="text-green-600 font-medium">{formatCurrency(sale.paidAmount)}</span>
            </div>
            {sale.debtAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-500">Còn nợ</span>
                <span className="text-red-600 font-medium">{formatCurrency(sale.debtAmount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-2">
              <span className="text-gray-500">Giá vốn</span>
              <span>{formatCurrency(sale.totalCost)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Lợi nhuận</span>
              <span className={sale.profit >= 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                {formatCurrency(sale.profit)}
                {sale.totalAmount > 0 && (
                  <span className="text-xs text-gray-400 ml-1">
                    ({((sale.profit / sale.totalAmount) * 100).toFixed(1)}%)
                  </span>
                )}
              </span>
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
                <tr className="border-b text-left text-gray-500">
                  <th className="pb-3 pr-4 font-medium">Sản phẩm</th>
                  <th className="pb-3 pr-4 font-medium">Đơn vị</th>
                  <th className="pb-3 pr-4 font-medium text-right">SL</th>
                  <th className="pb-3 pr-4 font-medium text-right">Đơn giá</th>
                  <th className="pb-3 pr-4 font-medium text-right">CK</th>
                  <th className="pb-3 pr-4 font-medium text-right">Thành tiền</th>
                  <th className="pb-3 pr-4 font-medium text-right">Giá vốn</th>
                  <th className="pb-3 font-medium text-right">Lợi nhuận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {(sale.items ?? []).map((item: any) => (
                  <tr key={item.id} className="hover:bg-gray-50">
                    <td className="py-3 pr-4">
                      <div className="font-medium">{item.product?.name ?? '—'}</div>
                      <div className="text-xs text-gray-400 font-mono">{item.product?.sku}</div>
                    </td>
                    <td className="py-3 pr-4 text-gray-500">{item.unitName}</td>
                    <td className="py-3 pr-4 text-right">{formatNumber(item.quantity)}</td>
                    <td className="py-3 pr-4 text-right">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-3 pr-4 text-right text-red-500">
                      {item.discount > 0 ? `- ${formatCurrency(item.discount)}` : '—'}
                    </td>
                    <td className="py-3 pr-4 text-right font-medium">{formatCurrency(item.totalAmount)}</td>
                    <td className="py-3 pr-4 text-right text-gray-500">{formatCurrency(item.totalCost)}</td>
                    <td className="py-3 text-right">
                      <span className={item.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {formatCurrency(item.profit)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <AlertDialog open={returnDialog} onOpenChange={setReturnDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận trả hàng?</AlertDialogTitle>
            <AlertDialogDescription>
              Hàng hoá sẽ được nhập lại kho. Hoá đơn sẽ chuyển sang trạng thái Trả hàng. Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Đóng</AlertDialogCancel>
            <AlertDialogAction onClick={handleReturn} className="bg-orange-600 hover:bg-orange-700">
              Xác nhận trả hàng
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
