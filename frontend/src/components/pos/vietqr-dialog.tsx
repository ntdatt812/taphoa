'use client';

import * as React from 'react';
import { QrCode, CheckCircle2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';

interface VietQRDialogProps {
  amount: number;
  isOpen: boolean;
  onClose: () => void;
  onConfirmPaid: () => void;
  saleCode?: string;
  customerCode?: string;
}

interface BankSettings {
  bankId: string;
  accountNo: string;
  accountName: string;
}

function getBankSettings(): BankSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('bankSettings');
    if (!raw) return null;
    return JSON.parse(raw) as BankSettings;
  } catch {
    return null;
  }
}

export function VietQRDialog({ amount, isOpen, onClose, onConfirmPaid, saleCode, customerCode }: VietQRDialogProps) {
  const [bank, setBank] = React.useState<BankSettings | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setBank(getBankSettings());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const transferNote = saleCode
    ? `THANHTOAN ${saleCode}`
    : customerCode
    ? `THANHTOAN ${customerCode}`
    : `Thanh toan ${amount}`;
  const addInfo = encodeURIComponent(transferNote);
  const qrUrl = bank
    ? `https://img.vietqr.io/image/${bank.bankId}-${bank.accountNo}-compact.png?amount=${amount}&addInfo=${addInfo}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b bg-blue-50">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-blue-600" />
            <span className="font-semibold text-blue-900">Thanh toán QR</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-blue-100 transition-colors">
            <X className="h-4 w-4 text-blue-700" />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 py-4 flex flex-col items-center gap-4">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">Số tiền cần thanh toán</p>
            <p className="text-3xl font-bold text-blue-600 tabular-nums mt-1">
              {formatCurrency(amount)}
            </p>
          </div>

          {!bank ? (
            <div className="text-center py-6 space-y-2">
              <QrCode className="h-16 w-16 text-muted-foreground/40 mx-auto" />
              <p className="text-sm text-muted-foreground">
                Chưa cấu hình thông tin ngân hàng.
              </p>
              <p className="text-xs text-muted-foreground">
                Vào Cài đặt &rarr; Thông tin ngân hàng để thiết lập.
              </p>
            </div>
          ) : (
            <>
              <div className="border-2 border-blue-200 rounded-lg p-2 bg-white shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrUrl!}
                  alt="VietQR"
                  width={220}
                  height={220}
                  className="rounded"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src =
                      'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><rect fill="%23f3f4f6" width="220" height="220"/><text x="50%" y="50%" font-family="sans-serif" font-size="13" fill="%236b7280" text-anchor="middle" dominant-baseline="middle">Không tải được QR</text></svg>';
                  }}
                />
              </div>
              <div className="text-center text-sm">
                <p className="font-medium">{bank.accountName}</p>
                <p className="text-muted-foreground">
                  {bank.bankId.toUpperCase()} · {bank.accountNo}
                </p>
              </div>
              {(saleCode || customerCode) && (
                <div className="w-full bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center">
                  <p className="text-xs text-amber-700 font-medium mb-1">Nội dung chuyển khoản</p>
                  <p className="text-sm font-mono font-bold text-amber-900 tracking-wide">
                    {transferNote}
                  </p>
                  <p className="text-xs text-amber-600 mt-1">
                    Hệ thống sẽ tự động xác nhận khi nhận được tiền
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 pb-5 flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            Huỷ
          </Button>
          <Button
            className="flex-1 bg-green-600 hover:bg-green-700 text-white gap-2"
            onClick={() => {
              onConfirmPaid();
              onClose();
            }}
          >
            <CheckCircle2 className="h-4 w-4" />
            Đã nhận tiền
          </Button>
        </div>
      </div>
    </div>
  );
}
