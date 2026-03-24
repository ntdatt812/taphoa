'use client';

import * as React from 'react';
import { Package } from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { usePosStore } from '@/stores/pos-store';
import { Product, ProductUnit } from '@/types';

interface UnitSelectorProps {
  product: Product | null;
  onClose: () => void;
}

export function UnitSelector({ product, onClose }: UnitSelectorProps) {
  const { addToCart } = usePosStore();

  const handleSelectUnit = (unit: ProductUnit) => {
    if (!product) return;
    addToCart({
      productId: product.id,
      productUnitId: unit.id,
      productName: product.name,
      unitName: unit.unitName,
      conversionRate: unit.conversionRate,
      unitPrice: unit.salePrice,
      maxStock: product.inventory?.quantity ?? 0,
    });
    onClose();
  };

  const activeUnits = product?.units.filter((u) => u.isActive) ?? [];

  return (
    <Dialog open={!!product} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-blue-500" />
            <span className="truncate">{product?.name}</span>
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-2 mt-2">
          {activeUnits
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((unit) => (
              <button
                key={unit.id}
                onClick={() => handleSelectUnit(unit)}
                className={cn(
                  'flex items-center justify-between rounded-lg border-2 px-4 py-3 text-left transition-colors',
                  'hover:border-blue-500 hover:bg-blue-50 focus:outline-none focus:border-blue-500 focus:bg-blue-50',
                  unit.isDefault ? 'border-blue-200 bg-blue-50/50' : 'border-border bg-white',
                )}
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-base">{unit.unitName}</span>
                  {unit.conversionRate !== 1 && (
                    <span className="text-xs text-muted-foreground">
                      1 {unit.unitName} = {unit.conversionRate} {product?.baseUnit}
                    </span>
                  )}
                  {unit.isDefault && (
                    <span className="text-xs text-blue-500 font-medium">Mặc định</span>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-lg font-bold text-blue-600 tabular-nums">
                    {formatCurrency(unit.salePrice)}
                  </span>
                </div>
              </button>
            ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
