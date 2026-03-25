'use client';

import * as React from 'react';
import { Trash2, ShoppingCart, Banknote, Building2, Layers, QrCode, Minus, Plus } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { usePosStore } from '@/stores/pos-store';
import { useCreateSale } from '@/hooks/use-sales';
import { CustomerSelect } from './customer-select';
import { ReceiptPreview } from './receipt-preview';
import { VietQRDialog } from './vietqr-dialog';
import { toast } from 'sonner';
import { Customer, Sale } from '@/types';

interface CartPanelProps {
  payButtonRef: React.RefObject<HTMLButtonElement | null>;
}

export function CartPanel({ payButtonRef }: CartPanelProps) {
  const [completedSale, setCompletedSale] = React.useState<Sale | null>(null);
  const [customerDiscountPercent, setCustomerDiscountPercent] = React.useState(0);
  const [showQRDialog, setShowQRDialog] = React.useState(false);
  const [selectedCustomerCode, setSelectedCustomerCode] = React.useState<string | undefined>(undefined);

  const {
    cart,
    customerId,
    customerName,
    discountAmount,
    paymentMethod,
    paidAmount,
    removeFromCart,
    updateQuantity,
    updateUnitPrice,
    setDiscountAmount,
    setPaymentMethod,
    setPaidAmount,
    clearCart,
    getSubtotal,
    getTotalAmount,
    getDebtAmount,
    getChangeAmount,
  } = usePosStore();

  const createSale = useCreateSale();

  const subtotal = getSubtotal();
  const totalAmount = getTotalAmount();
  const debtAmount = getDebtAmount();
  const changeAmount = getChangeAmount();

  const handleCustomerSelect = (customer: Customer | null) => {
    setSelectedCustomerCode(customer?.code);
    if (customer && customer.discountPercent > 0) {
      setCustomerDiscountPercent(customer.discountPercent);
      const autoDiscount = Math.round(subtotal * customer.discountPercent / 100);
      setDiscountAmount(autoDiscount);
    } else {
      setCustomerDiscountPercent(0);
      setDiscountAmount(0);
    }
  };

  // Recalculate customer discount when subtotal changes
  React.useEffect(() => {
    if (customerDiscountPercent > 0) {
      const autoDiscount = Math.round(subtotal * customerDiscountPercent / 100);
      setDiscountAmount(autoDiscount);
    }
  }, [subtotal, customerDiscountPercent, setDiscountAmount]);

  // When switching to CASH, auto-fill paidAmount = totalAmount
  const handlePaymentMethod = (method: 'CASH' | 'TRANSFER' | 'MIXED') => {
    setPaymentMethod(method);
    if (method === 'CASH' || method === 'TRANSFER') {
      setPaidAmount(totalAmount);
    }
  };

  // Update paidAmount when total changes (for CASH/TRANSFER modes)
  React.useEffect(() => {
    if (paymentMethod !== 'MIXED') {
      setPaidAmount(totalAmount);
    }
  }, [totalAmount, paymentMethod, setPaidAmount]);

  const handlePay = async () => {
    if (cart.length === 0) return;

    if (debtAmount > 0 && !customerId) {
      toast.error('Vui lòng chọn khách hàng khi có nợ');
      return;
    }

    try {
      const result = await createSale.mutateAsync({
        customerId: customerId ?? undefined,
        discountAmount: discountAmount > 0 ? discountAmount : undefined,
        paymentMethod,
        paidAmount,
        items: cart.map((item) => ({
          productId: item.productId,
          productUnitId: item.productUnitId,
          unitName: item.unitName,
          conversionRate: item.conversionRate,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount > 0 ? item.discount : undefined,
        })),
      });

      const sale = result.data;
      toast.success(`Thanh toán thành công! Mã HĐ: ${sale.code}`);
      setCompletedSale(sale);
      setCustomerDiscountPercent(0);
      clearCart();
    } catch {
      toast.error('Thanh toán thất bại. Vui lòng thử lại.');
    }
  };

  return (
    <div className="flex flex-col h-full bg-muted">
      {/* Customer selector */}
      <div className="p-3 bg-white border-b">
        <CustomerSelect onCustomerSelect={handleCustomerSelect} />
      </div>

      {/* Cart items */}
      <div className="flex-1 overflow-hidden">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3 p-6">
            <ShoppingCart className="h-12 w-12 opacity-20" />
            <p className="text-sm text-center">Giỏ hàng trống. Chọn sản phẩm để bắt đầu.</p>
          </div>
        ) : (
          <ScrollArea className="h-full">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-muted z-10">
                <tr>
                  <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground w-6">#</th>
                  <th className="text-left px-2 py-2 text-xs font-medium text-muted-foreground">Sản phẩm</th>
                  <th className="text-center px-2 py-2 text-xs font-medium text-muted-foreground w-16">SL</th>
                  <th className="text-right px-2 py-2 text-xs font-medium text-muted-foreground w-24">Đơn giá</th>
                  <th className="text-right px-2 py-2 text-xs font-medium text-muted-foreground w-24">T.Tiền</th>
                  <th className="w-8" />
                </tr>
              </thead>
              <tbody>
                {cart.map((item, idx) => {
                  const lineTotal =
                    item.unitPrice * item.quantity - item.discount * item.quantity;
                  return (
                    <tr key={`${item.productUnitId}-${idx}`} className="border-b bg-white hover:bg-muted/50">
                      <td className="px-3 py-1.5 text-xs text-muted-foreground">{idx + 1}</td>
                      <td className="px-2 py-1.5">
                        <div className="font-medium leading-tight text-xs line-clamp-2">
                          {item.productName}
                        </div>
                        <div className="text-[10px] text-muted-foreground">{item.unitName}</div>
                      </td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-0.5">
                          <button
                            aria-label="Giảm số lượng"
                            onClick={() => updateQuantity(idx, Math.max(1, item.quantity - 1))}
                            className="h-7 w-7 flex items-center justify-center rounded border border-border bg-white hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <Input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) => {
                              const v = parseInt(e.target.value, 10);
                              if (!isNaN(v)) updateQuantity(idx, v);
                            }}
                            className="h-7 w-10 text-center text-sm tabular-nums px-1 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <button
                            aria-label="Tăng số lượng"
                            onClick={() => updateQuantity(idx, item.quantity + 1)}
                            className="h-7 w-7 flex items-center justify-center rounded border border-border bg-white hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-2 py-1.5">
                        <Input
                          type="number"
                          min={0}
                          value={item.unitPrice}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10);
                            if (!isNaN(v) && v >= 0) updateUnitPrice(idx, v);
                          }}
                          className="h-7 w-24 text-right text-xs tabular-nums px-1"
                        />
                      </td>
                      <td className="px-2 py-1.5 text-right">
                        <span className="text-sm font-semibold tabular-nums">
                          {formatCurrency(lineTotal)}
                        </span>
                      </td>
                      <td className="px-1 py-1.5">
                        <button
                          onClick={() => removeFromCart(idx)}
                          className="p-1 rounded text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title="Xoá"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </ScrollArea>
        )}
      </div>

      {/* Summary + Payment */}
      <div className="border-t bg-white">
        {/* Summary */}
        <div className="px-4 pt-3 pb-2 space-y-1.5 text-sm">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Tạm tính:</span>
            <span className="tabular-nums font-medium">{formatCurrency(subtotal)}</span>
          </div>
          {customerDiscountPercent > 0 ? (
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">CK khách hàng ({customerDiscountPercent}%):</span>
              <span className="tabular-nums text-blue-600 font-medium">- {formatCurrency(discountAmount)}</span>
            </div>
          ) : (
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Chiết khấu:</span>
              <div className="flex items-center gap-1">
                <Input
                  type="number"
                  min={0}
                  value={discountAmount || ''}
                  placeholder="0"
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setDiscountAmount(isNaN(v) ? 0 : v);
                  }}
                  className="h-7 w-28 text-right text-sm tabular-nums px-2"
                />
              </div>
            </div>
          )}
          <Separator />
          <div className="flex justify-between items-center pt-1">
            <span className="text-base font-bold">TỔNG CỘNG:</span>
            <span className="text-xl font-bold text-blue-600 tabular-nums">
              {formatCurrency(totalAmount)}
            </span>
          </div>
        </div>

        <Separator />

        {/* Payment method */}
        <div className="px-4 pt-2 pb-1">
          <div className="flex gap-1.5 mb-2">
            {(
              [
                { method: 'CASH', label: 'Tiền mặt', icon: Banknote },
                { method: 'TRANSFER', label: 'Chuyển khoản', icon: Building2 },
                { method: 'MIXED', label: 'Kết hợp', icon: Layers },
              ] as const
            ).map(({ method, label, icon: Icon }) => (
              <button
                key={method}
                onClick={() => handlePaymentMethod(method)}
                className={cn(
                  'flex-1 flex flex-col items-center gap-0.5 rounded-lg border-2 py-2 px-1 text-xs font-medium transition-colors',
                  paymentMethod === method
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-border bg-white text-muted-foreground hover:border-blue-300 hover:text-blue-600',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
            <button
              onClick={() => {
                if (cart.length === 0) return;
                handlePaymentMethod('TRANSFER');
                setShowQRDialog(true);
              }}
              className={cn(
                'flex-1 flex flex-col items-center gap-0.5 rounded-lg border-2 py-2 px-1 text-xs font-medium transition-colors',
                showQRDialog
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-border bg-white text-muted-foreground hover:border-blue-300 hover:text-blue-600',
              )}
            >
              <QrCode className="h-4 w-4" />
              QR Pay
            </button>
          </div>

          {/* Paid amount */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Khách đưa:</span>
            <Input
              type="number"
              min={0}
              value={paidAmount || ''}
              placeholder="0"
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                setPaidAmount(isNaN(v) ? 0 : v);
              }}
              className="h-8 w-36 text-right text-sm tabular-nums font-semibold px-2"
            />
          </div>

          {/* Change / Debt */}
          <div className="flex justify-between items-center text-sm mb-3">
            {changeAmount > 0 ? (
              <>
                <span className="text-muted-foreground">Tiền thừa:</span>
                <span className="font-semibold text-green-600 tabular-nums">
                  {formatCurrency(changeAmount)}
                </span>
              </>
            ) : debtAmount > 0 ? (
              <>
                <span className="text-red-600 font-medium">Còn nợ:</span>
                <span className="font-bold text-red-600 tabular-nums">
                  {formatCurrency(debtAmount)}
                </span>
              </>
            ) : (
              <>
                <span className="text-muted-foreground">Tiền thừa:</span>
                <span className="tabular-nums">—</span>
              </>
            )}
          </div>
        </div>

        {/* Pay button */}
        <div className="px-4 pb-4">
          <Button
            ref={payButtonRef as React.RefObject<HTMLButtonElement>}
            onClick={handlePay}
            disabled={cart.length === 0 || createSale.isPending}
            className={cn(
              'w-full h-12 text-base font-bold gap-2 transition-all',
              cart.length > 0
                ? 'bg-green-600 hover:bg-green-700 text-white shadow-md hover:shadow-lg'
                : 'bg-muted-foreground/30 text-muted-foreground',
            )}
          >
            {createSale.isPending ? (
              <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <ShoppingCart className="h-5 w-5" />
            )}
            THANH TOÁN (F12)
            {cart.length > 0 && (
              <span className="ml-1 inline-flex items-center justify-center h-5 min-w-[1.25rem] px-1 rounded-full bg-white/20 text-white text-xs font-bold tabular-nums">
                {cart.length}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Receipt preview dialog */}
      <ReceiptPreview
        sale={completedSale}
        onClose={() => setCompletedSale(null)}
      />

      {/* VietQR payment dialog */}
      <VietQRDialog
        amount={totalAmount}
        isOpen={showQRDialog}
        onClose={() => setShowQRDialog(false)}
        onConfirmPaid={handlePay}
        customerCode={selectedCustomerCode}
      />
    </div>
  );
}
