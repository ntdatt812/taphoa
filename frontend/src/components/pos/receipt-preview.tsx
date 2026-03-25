'use client';

import * as React from 'react';
import { Printer, X } from 'lucide-react';
import { cn, formatCurrency, formatDateTime } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sale } from '@/types';
import { printReceipt } from '@/lib/print';
import { renderReceiptHtml } from './receipt-template';

interface ReceiptPreviewProps {
  sale: Sale | null;
  onClose: () => void;
}

const STORE_INFO = {
  name: 'Tạp Hoá Phát Đạt',
  address: '123 Đường Lê Lợi, P. Bến Nghé, Q.1, TP.HCM',
  phone: '0901 234 567',
};

const AUTO_PRINT_KEY = 'pos_auto_print';

export function ReceiptPreview({ sale, onClose }: ReceiptPreviewProps) {
  const [autoPrint, setAutoPrint] = React.useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(AUTO_PRINT_KEY) === 'true';
  });

  const handlePrint = React.useCallback(() => {
    if (!sale) return;
    const html = renderReceiptHtml(sale, STORE_INFO, '80mm');
    printReceipt(html);
  }, [sale]);

  // Auto-print when a new sale arrives and preference is enabled
  React.useEffect(() => {
    if (sale && autoPrint) {
      // Small delay so the dialog has mounted first
      const timer = setTimeout(handlePrint, 300);
      return () => clearTimeout(timer);
    }
  }, [sale?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleAutoPrint = () => {
    const next = !autoPrint;
    setAutoPrint(next);
    localStorage.setItem(AUTO_PRINT_KEY, String(next));
  };

  if (!sale) return null;

  const changeAmount = Math.max(0, sale.paidAmount - sale.totalAmount);
  const debtAmount = sale.debtAmount;

  return (
    <Dialog open={!!sale} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md print:shadow-none print:border-0">
        <DialogHeader className="print:hidden">
          <DialogTitle>Hoá đơn bán hàng</DialogTitle>
        </DialogHeader>

        {/* Receipt content */}
        <div id="receipt-content" className="text-sm font-mono">
          {/* Store header */}
          <div className="text-center mb-4">
            <h2 className="text-xl font-bold uppercase">{STORE_INFO.name}</h2>
            <p className="text-xs text-muted-foreground mt-1">{STORE_INFO.address}</p>
            <p className="text-xs text-muted-foreground">ĐT: {STORE_INFO.phone}</p>
          </div>

          <Separator className="my-3" />

          <div className="text-center mb-3">
            <h3 className="text-base font-bold uppercase tracking-widest">Hoá Đơn Bán Hàng</h3>
          </div>

          {/* Sale info */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs mb-3">
            <div>
              <span className="text-muted-foreground">Mã HĐ: </span>
              <span className="font-semibold">{sale.code}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Ngày: </span>
              <span>{formatDateTime(sale.soldAt)}</span>
            </div>
            {sale.customer && (
              <>
                <div>
                  <span className="text-muted-foreground">Khách: </span>
                  <span className="font-semibold">{sale.customer.name}</span>
                </div>
                {sale.customer.phone && (
                  <div>
                    <span className="text-muted-foreground">ĐT: </span>
                    <span>{sale.customer.phone}</span>
                  </div>
                )}
              </>
            )}
            {sale.creator && (
              <div className="col-span-2">
                <span className="text-muted-foreground">Thu ngân: </span>
                <span>{sale.creator.fullName}</span>
              </div>
            )}
          </div>

          <Separator className="my-3" />

          {/* Items table */}
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b">
                <th className="text-left py-1">Sản phẩm</th>
                <th className="text-center py-1 w-8">SL</th>
                <th className="text-right py-1 w-20">Đơn giá</th>
                <th className="text-right py-1 w-20">T.Tiền</th>
              </tr>
            </thead>
            <tbody>
              {sale.items?.map((item, idx) => {
                const itemTotal = item.unitPrice * item.quantity - (item.discount ?? 0) * item.quantity;
                return (
                  <tr key={item.id} className={cn('border-b border-dashed', idx % 2 === 0 ? '' : 'bg-muted/50')}>
                    <td className="py-1.5 pr-2">
                      <div className="font-medium leading-tight">
                        {item.product?.name ?? '—'}
                      </div>
                      <div className="text-muted-foreground text-[10px]">
                        {item.unitName}
                        {item.discount > 0 && (
                          <span className="ml-1 text-orange-500">
                            CK: {formatCurrency(item.discount)}/ĐV
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-1.5 text-center tabular-nums">{item.quantity}</td>
                    <td className="py-1.5 text-right tabular-nums">{formatCurrency(item.unitPrice)}</td>
                    <td className="py-1.5 text-right tabular-nums font-medium">{formatCurrency(itemTotal)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <Separator className="my-3" />

          {/* Totals */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tạm tính:</span>
              <span className="tabular-nums">{formatCurrency(sale.subtotal)}</span>
            </div>
            {sale.discountAmount > 0 && (
              <div className="flex justify-between text-orange-600">
                <span>Chiết khấu:</span>
                <span className="tabular-nums">- {formatCurrency(sale.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold border-t pt-2 mt-2">
              <span>TỔNG CỘNG:</span>
              <span className="tabular-nums text-blue-600">{formatCurrency(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Thanh toán ({sale.paymentMethod === 'CASH' ? 'Tiền mặt' : sale.paymentMethod === 'TRANSFER' ? 'CK' : 'Kết hợp'}):
              </span>
              <span className="tabular-nums">{formatCurrency(sale.paidAmount)}</span>
            </div>
            {changeAmount > 0 && (
              <div className="flex justify-between text-green-600 font-medium">
                <span>Tiền thừa:</span>
                <span className="tabular-nums">{formatCurrency(changeAmount)}</span>
              </div>
            )}
            {debtAmount > 0 && (
              <div className="flex justify-between text-red-600 font-medium">
                <span>Còn nợ:</span>
                <span className="tabular-nums">{formatCurrency(debtAmount)}</span>
              </div>
            )}
          </div>

          <Separator className="my-3" />

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground space-y-1">
            <p>Cảm ơn quý khách đã mua hàng!</p>
            <p>Hẹn gặp lại lần sau.</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 mt-4 print:hidden">
          <div className="flex gap-2">
            <Button onClick={handlePrint} className="flex-1 gap-2">
              <Printer className="h-4 w-4" />
              In hoá đơn
            </Button>
            <Button variant="outline" onClick={onClose} className="gap-2">
              <X className="h-4 w-4" />
              Đóng
            </Button>
          </div>
          {/* Auto-print preference */}
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoPrint}
              onChange={toggleAutoPrint}
              className="accent-primary"
            />
            Tự động in sau mỗi lần bán hàng
          </label>
        </div>
      </DialogContent>
    </Dialog>
  );
}
