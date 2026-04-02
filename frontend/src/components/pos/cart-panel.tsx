'use client';

import * as React from 'react';
import { Trash2, ShoppingCart, Banknote, Building2, Layers, QrCode, Minus, Plus } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

  React.useEffect(() => {
    if (customerDiscountPercent > 0) {
      const autoDiscount = Math.round(subtotal * customerDiscountPercent / 100);
      setDiscountAmount(autoDiscount);
    }
  }, [subtotal, customerDiscountPercent, setDiscountAmount]);

  const handlePaymentMethod = (method: 'CASH' | 'TRANSFER' | 'MIXED') => {
    setPaymentMethod(method);
    if (method === 'CASH' || method === 'TRANSFER') {
      setPaidAmount(totalAmount);
    }
  };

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
          productUnitId: item.productUnitId,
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
    <div className="flex flex-col h-full bg-muted/30">
      {/* Customer selector — compact */}
      <div className="px-3 py-2 bg-white border-b shrink-0">
        <CustomerSelect onCustomerSelect={handleCustomerSelect} />
      </div>

      {/* Cart items — scrollable, takes remaining space */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2 p-4">
            <ShoppingCart className="h-10 w-10 opacity-20" />
            <p className="text-xs text-center">Giỏ hàng trống</p>
          </div>
        ) : (
          <ScrollArea className="h-full">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur-sm z-10">
                <tr>
                  <th className="text-left pl-3 pr-1 py-1.5 font-medium text-muted-foreground w-5">#</th>
                  <th className="text-left px-1 py-1.5 font-medium text-muted-foreground">SP</th>
                  <th className="text-center px-1 py-1.5 font-medium text-muted-foreground w-[88px]">SL</th>
                  <th className="text-right px-1 py-1.5 font-medium text-muted-foreground w-20">Đơn giá</th>
                  <th className="text-right px-1 py-1.5 font-medium text-muted-foreground w-20">T.Tiền</th>
                  <th className="w-7" />
                </tr>
              </thead>
              <tbody>
                {cart.map((item, idx) => {
                  const lineTotal = item.unitPrice * item.quantity - item.discount * item.quantity;
                  return (
                    <tr key={`${item.productUnitId}-${idx}`} className="border-b border-border/50 bg-white hover:bg-muted/30">
                      <td className="pl-3 pr-1 py-1 text-muted-foreground">{idx + 1}</td>
                      <td className="px-1 py-1">
                        <div className="font-medium leading-tight line-clamp-1">{item.productName}</div>
                        <div className="text-[10px] text-muted-foreground leading-none mt-0.5">{item.unitName}</div>
                      </td>
                      <td className="px-1 py-1">
                        <div className="flex items-center gap-px">
                          <button
                            aria-label="Giảm"
                            onClick={() => updateQuantity(idx, Math.max(1, item.quantity - 1))}
                            className="h-6 w-6 flex items-center justify-center rounded border border-border bg-white hover:bg-muted text-muted-foreground"
                          >
                            <Minus className="h-2.5 w-2.5" />
                          </button>
                          <Input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) => {
                              const v = parseInt(e.target.value, 10);
                              if (!isNaN(v)) updateQuantity(idx, v);
                            }}
                            className="h-6 w-9 text-center text-xs tabular-nums px-0.5 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                          />
                          <button
                            aria-label="Tăng"
                            onClick={() => updateQuantity(idx, item.quantity + 1)}
                            className="h-6 w-6 flex items-center justify-center rounded border border-border bg-white hover:bg-muted text-muted-foreground"
                          >
                            <Plus className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-1 py-1">
                        <Input
                          type="number"
                          min={0}
                          value={item.unitPrice}
                          onChange={(e) => {
                            const v = parseInt(e.target.value, 10);
                            if (!isNaN(v) && v >= 0) updateUnitPrice(idx, v);
                          }}
                          className="h-6 w-20 text-right text-xs tabular-nums px-1"
                        />
                      </td>
                      <td className="px-1 py-1 text-right">
                        <span className="font-semibold tabular-nums">{formatCurrency(lineTotal)}</span>
                      </td>
                      <td className="px-1 py-1">
                        <button
                          onClick={() => removeFromCart(idx)}
                          className="p-0.5 rounded text-red-400 hover:text-red-600 hover:bg-red-50"
                          title="Xoá"
                        >
                          <Trash2 className="h-3 w-3" />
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

      {/* Bottom panel: summary + payment — fixed, compact */}
      <div className="border-t bg-white shrink-0">
        {/* Summary row */}
        <div className="px-3 pt-2 pb-1 space-y-1 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Tạm tính ({cart.length} SP):</span>
            <span className="tabular-nums font-medium">{formatCurrency(subtotal)}</span>
          </div>
          {customerDiscountPercent > 0 ? (
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">CK {customerDiscountPercent}%:</span>
              <span className="tabular-nums text-blue-600 font-medium">-{formatCurrency(discountAmount)}</span>
            </div>
          ) : (
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Chiết khấu:</span>
              <Input
                type="number"
                min={0}
                value={discountAmount || ''}
                placeholder="0"
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  setDiscountAmount(isNaN(v) ? 0 : v);
                }}
                className="h-6 w-24 text-right text-xs tabular-nums px-1"
              />
            </div>
          )}
          <div className="flex justify-between items-center pt-1 border-t border-dashed">
            <span className="text-sm font-bold">TỔNG:</span>
            <span className="text-lg font-bold text-blue-600 tabular-nums">{formatCurrency(totalAmount)}</span>
          </div>
        </div>

        {/* Payment method — single row */}
        <div className="px-3 py-1.5">
          <div className="flex gap-1">
            {(
              [
                { method: 'CASH', label: 'Tiền mặt', icon: Banknote },
                { method: 'TRANSFER', label: 'CK', icon: Building2 },
                { method: 'MIXED', label: 'Kết hợp', icon: Layers },
              ] as const
            ).map(({ method, label, icon: Icon }) => (
              <button
                key={method}
                onClick={() => handlePaymentMethod(method)}
                className={cn(
                  'flex-1 flex items-center justify-center gap-1 rounded-md border py-1.5 px-1 text-[11px] font-medium transition-colors',
                  paymentMethod === method
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-border bg-white text-muted-foreground hover:border-blue-300',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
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
                'flex items-center justify-center gap-1 rounded-md border py-1.5 px-2 text-[11px] font-medium transition-colors',
                showQRDialog
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-border bg-white text-muted-foreground hover:border-blue-300',
              )}
            >
              <QrCode className="h-3.5 w-3.5" />
              QR
            </button>
          </div>
        </div>

        {/* Paid + change — single row */}
        <div className="px-3 pb-1.5 flex items-center gap-2 text-xs">
          <span className="text-muted-foreground whitespace-nowrap">Khách đưa:</span>
          <Input
            type="number"
            min={0}
            value={paidAmount || ''}
            placeholder="0"
            onChange={(e) => {
              const v = parseInt(e.target.value, 10);
              setPaidAmount(isNaN(v) ? 0 : v);
            }}
            className="h-6 w-28 text-right text-xs tabular-nums font-semibold px-1"
          />
          <div className="ml-auto flex items-center gap-1 whitespace-nowrap">
            {changeAmount > 0 ? (
              <>
                <span className="text-muted-foreground">Thừa:</span>
                <span className="font-semibold text-green-600 tabular-nums">{formatCurrency(changeAmount)}</span>
              </>
            ) : debtAmount > 0 ? (
              <>
                <span className="text-red-600">Nợ:</span>
                <span className="font-bold text-red-600 tabular-nums">{formatCurrency(debtAmount)}</span>
              </>
            ) : null}
          </div>
        </div>

        {/* Pay button */}
        <div className="px-3 pb-2">
          <Button
            ref={payButtonRef as React.RefObject<HTMLButtonElement>}
            onClick={handlePay}
            disabled={cart.length === 0 || createSale.isPending}
            className={cn(
              'w-full h-10 text-sm font-bold gap-2 transition-all',
              cart.length > 0
                ? 'bg-green-600 hover:bg-green-700 text-white shadow-md'
                : 'bg-muted-foreground/30 text-muted-foreground',
            )}
          >
            {createSale.isPending ? (
              <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <ShoppingCart className="h-4 w-4" />
            )}
            THANH TOÁN (F12)
            {cart.length > 0 && (
              <span className="ml-1 inline-flex items-center justify-center h-4 min-w-[1rem] px-1 rounded-full bg-white/20 text-white text-[10px] font-bold tabular-nums">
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
