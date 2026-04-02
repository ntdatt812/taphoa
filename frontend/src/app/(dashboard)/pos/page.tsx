'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, ShoppingBag, Trash2 } from 'lucide-react';
import { cn, formatDateTime } from '@/lib/utils';
import { Button } from '@/components/ui/button';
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
import { ProductSearch } from '@/components/pos/product-search';
import { CartPanel } from '@/components/pos/cart-panel';
import { QuickProductDialog } from '@/components/pos/quick-product-dialog';
import { usePosStore } from '@/stores/pos-store';
import { useAuthStore } from '@/stores/auth-store';
import { useBarcodeScanner } from '@/hooks/use-barcode-scanner';
import { productsService } from '@/services/products.service';
import { toast } from 'sonner';

export default function PosPage() {
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const payButtonRef = React.useRef<HTMLButtonElement>(null);
  const [showClearConfirm, setShowClearConfirm] = React.useState(false);
  const [showQuickCreate, setShowQuickCreate] = React.useState(false);
  const [scannedBarcode, setScannedBarcode] = React.useState('');
  const [now, setNow] = React.useState(() => new Date().toISOString());

  const { clearCart, cart, setPaymentMethod, addToCart } = usePosStore();
  const { user } = useAuthStore();

  // Barcode scanner integration
  useBarcodeScanner({
    onScan: async (barcode) => {
      try {
        const result = await productsService.search(barcode);
        const products = result.data;

        if (!products || products.length === 0) {
          setScannedBarcode(barcode);
          setShowQuickCreate(true);
          return;
        }

        // Find exact barcode match (product barcode or unit barcode)
        const product = products[0];
        const matchedUnit =
          product.units.find((u) => u.barcode === barcode && u.isActive) ??
          product.units.find((u) => u.isDefault && u.isActive) ??
          product.units.find((u) => u.isActive);

        if (!matchedUnit) {
          toast.error(`Sản phẩm ${product.name} không có đơn vị bán`);
          return;
        }

        const stock = product.inventory?.quantity ?? 0;
        if (stock <= 0) {
          toast.error(`${product.name} đã hết hàng`);
          return;
        }

        addToCart({
          productId: product.id,
          productUnitId: matchedUnit.id,
          productName: product.name,
          unitName: matchedUnit.unitName,
          conversionRate: matchedUnit.conversionRate,
          unitPrice: matchedUnit.salePrice,
          maxStock: stock,
        });

        toast.success(`${product.name} (${matchedUnit.unitName})`, {
          duration: 1500,
        });
      } catch {
        toast.error(`Lỗi quét barcode: ${barcode}`);
      }
    },
  });

  // Update clock every minute
  React.useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date().toISOString());
    }, 60_000);
    return () => clearInterval(timer);
  }, []);

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't fire shortcuts when typing in inputs (except F-keys)
      const isInput =
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement;

      if (e.key === 'F1') {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (e.key === 'F8') {
        e.preventDefault();
        setPaymentMethod('CASH');
        return;
      }

      if (e.key === 'F9') {
        e.preventDefault();
        setPaymentMethod('TRANSFER');
        return;
      }

      if (e.key === 'F12') {
        e.preventDefault();
        payButtonRef.current?.click();
        return;
      }

      if (e.key === 'Escape' && !isInput) {
        e.preventDefault();
        if (cart.length > 0) {
          setShowClearConfirm(true);
        }
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cart.length, setPaymentMethod]);

  const handleClearCart = () => {
    clearCart();
    setShowClearConfirm(false);
    // Refocus search after clearing
    setTimeout(() => searchInputRef.current?.focus(), 50);
  };

  return (
    <div className="flex flex-col h-screen bg-white overflow-hidden">
      {/* Header */}
      <header className="flex items-center justify-between h-14 px-4 border-b bg-white shadow-sm shrink-0 z-10">
        <div className="flex items-center gap-3">
          <ShoppingBag className="h-6 w-6 text-blue-600" />
          <div>
            <h1 className="text-lg font-bold leading-tight">POS - Bán hàng</h1>
            <p className="text-xs text-muted-foreground leading-none hidden sm:block">
              {formatDateTime(now)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {user && (
            <span className="text-sm text-muted-foreground hidden md:block">
              Thu ngân: <span className="font-medium text-foreground">{user.fullName}</span>
            </span>
          )}
          {cart.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowClearConfirm(true)}
              className="gap-1.5 text-red-500 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              <span className="hidden sm:inline">Xoá giỏ</span>
            </Button>
          )}
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
              Thoát
            </Link>
          </Button>
        </div>
      </header>

      {/* Main content: 2-panel layout — fill remaining viewport exactly */}
      <main className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
        {/* Left panel: product search */}
        <div className="flex flex-col flex-1 min-h-0 md:w-[60%] md:flex-none border-b md:border-b-0 md:border-r overflow-hidden">
          <ProductSearch searchInputRef={searchInputRef} />
        </div>

        {/* Right panel: cart */}
        <div className="flex flex-col flex-1 min-h-0 md:w-[40%] md:flex-none overflow-hidden">
          <CartPanel payButtonRef={payButtonRef} />
        </div>
      </main>

      {/* Keyboard shortcut hints */}
      <footer className="hidden lg:flex items-center gap-4 px-4 h-8 bg-muted border-t text-[10px] text-muted-foreground shrink-0">
        <span><kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">F1</kbd> Tìm kiếm</span>
        <span><kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">F8</kbd> Tiền mặt</span>
        <span><kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">F9</kbd> Chuyển khoản</span>
        <span><kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">F12</kbd> Thanh toán</span>
        <span><kbd className="px-1 py-0.5 bg-white border rounded text-[10px]">Esc</kbd> Xoá giỏ hàng</span>
      </footer>

      {/* Quick product creation dialog */}
      <QuickProductDialog
        barcode={scannedBarcode}
        isOpen={showQuickCreate}
        onClose={() => setShowQuickCreate(false)}
        onCreated={(product) => {
          const unit = product.units?.[0];
          if (unit) {
            addToCart({
              productId: product.id,
              productUnitId: unit.id,
              productName: product.name,
              unitName: unit.unitName,
              conversionRate: unit.conversionRate,
              unitPrice: unit.salePrice,
              maxStock: 9999,
            });
            toast.success(`${product.name} đã thêm vào giỏ`, { duration: 1500 });
          }
        }}
      />

      {/* Clear cart confirmation dialog */}
      <AlertDialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá giỏ hàng?</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn xoá toàn bộ {cart.length} sản phẩm trong giỏ hàng? Thao tác này
              không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleClearCart}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Xoá giỏ hàng
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
