'use client';

import * as React from 'react';
import { Search, Package, AlertCircle } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useSearchProducts, useProducts } from '@/hooks/use-products';
import { usePosStore } from '@/stores/pos-store';
import { UnitSelector } from './unit-selector';
import { Product } from '@/types';

interface ProductSearchProps {
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

export function ProductSearch({ searchInputRef }: ProductSearchProps) {
  const [query, setQuery] = React.useState('');
  const [debouncedQuery, setDebouncedQuery] = React.useState('');
  const [selectedProduct, setSelectedProduct] = React.useState<Product | null>(null);

  const { addToCart } = usePosStore();

  // Debounce 300ms
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data, isLoading, isFetching } = useSearchProducts(debouncedQuery, { limit: 24 });
  const { data: allData, isLoading: allLoading } = useProducts({ limit: 48, sortBy: 'name' });

  const products = debouncedQuery.length > 0
    ? (data?.data ?? [])
    : (allData?.data?.data ?? []);

  const handleProductClick = (product: Product) => {
    const activeUnits = product.units.filter((u) => u.isActive);
    if (activeUnits.length <= 1) {
      const unit = activeUnits[0];
      if (!unit) return;
      addToCart({
        productId: product.id,
        productUnitId: unit.id,
        productName: product.name,
        unitName: unit.unitName,
        conversionRate: unit.conversionRate,
        unitPrice: unit.salePrice,
        maxStock: product.inventory?.quantity ?? 0,
      });
    } else {
      setSelectedProduct(product);
    }
  };

  const getStockStatus = (product: Product) => {
    const qty = product.inventory?.quantity ?? 0;
    if (qty <= 0) return { label: 'Hết hàng', variant: 'destructive' as const };
    if (qty <= product.minStock) return { label: `Còn ${qty}`, variant: 'secondary' as const };
    return { label: `Còn ${qty}`, variant: 'outline' as const };
  };

  const defaultUnit = (product: Product) =>
    product.units.find((u) => u.isDefault && u.isActive) ??
    product.units.find((u) => u.isActive);

  return (
    <div className="flex flex-col h-full">
      {/* Search bar */}
      <div className="p-3 border-b bg-white shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            ref={searchInputRef as React.RefObject<HTMLInputElement>}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm sản phẩm / Quét barcode (F1)"
            className="pl-10 h-9 text-sm"
            autoFocus
            autoComplete="off"
          />
          {(isLoading || isFetching) && query.length > 0 && (
            <div className="absolute right-3 top-1/2 -translate-y-1/2">
              <div className="h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            </div>
          )}
        </div>
      </div>

      {/* Product grid — scrollable within available space */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3">
        {(debouncedQuery.length > 0 ? isLoading : allLoading) ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
        ) : debouncedQuery.length > 0 && products.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-2">
            <AlertCircle className="h-8 w-8 opacity-30" />
            <p className="text-xs">Không tìm thấy sản phẩm nào</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2">
            {products.map((product) => {
              const unit = defaultUnit(product);
              const stock = getStockStatus(product);
              const isOutOfStock = (product.inventory?.quantity ?? 0) <= 0;
              const activeUnits = product.units.filter((u) => u.isActive);

              return (
                <button
                  key={product.id}
                  onClick={() => !isOutOfStock && handleProductClick(product)}
                  disabled={isOutOfStock}
                  className={cn(
                    'flex flex-col rounded-lg border p-2.5 text-left transition-all duration-150',
                    'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1',
                    isOutOfStock
                      ? 'border-border bg-muted opacity-60 cursor-not-allowed'
                      : 'border-border bg-white hover:border-blue-400 hover:shadow-md cursor-pointer active:scale-[0.97]',
                  )}
                >
                  <div className="flex items-start justify-between gap-1 mb-0.5">
                    <Package className="h-3.5 w-3.5 text-blue-400 shrink-0 mt-0.5" />
                    <Badge variant={stock.variant} className="text-[9px] px-1 py-0 shrink-0 leading-tight">
                      {stock.label}
                    </Badge>
                  </div>
                  <p className="text-xs font-semibold leading-tight line-clamp-2 flex-1 mb-1">
                    {product.name}
                  </p>
                  <div className="mt-auto">
                    <p className="text-sm font-bold text-blue-600 tabular-nums leading-tight">
                      {unit ? formatCurrency(unit.salePrice) : '—'}
                    </p>
                    <p className="text-[10px] text-muted-foreground leading-tight">
                      {unit?.unitName ?? product.baseUnit}
                      {activeUnits.length > 1 && (
                        <span className="ml-1 text-orange-500">+{activeUnits.length - 1} ĐV</span>
                      )}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Unit selector dialog */}
      <UnitSelector
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
}
