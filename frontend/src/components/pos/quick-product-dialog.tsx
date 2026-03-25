'use client';

import * as React from 'react';
import { PackagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCreateProduct } from '@/hooks/use-products';
import { toast } from 'sonner';

interface QuickProductDialogProps {
  barcode: string;
  isOpen: boolean;
  onClose: () => void;
  onCreated: (product: any) => void;
}

export function QuickProductDialog({ barcode, isOpen, onClose, onCreated }: QuickProductDialogProps) {
  const [name, setName] = React.useState('');
  const [sku, setSku] = React.useState('');
  const [baseUnit, setBaseUnit] = React.useState('Cái');
  const [salePrice, setSalePrice] = React.useState<number>(0);
  const [costPrice, setCostPrice] = React.useState<number>(0);

  const createProduct = useCreateProduct();

  React.useEffect(() => {
    if (isOpen) {
      setName('');
      setSku(barcode);
      setBaseUnit('Cái');
      setSalePrice(0);
      setCostPrice(0);
    }
  }, [isOpen, barcode]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim() || salePrice <= 0) return;

    try {
      const result = await createProduct.mutateAsync({
        sku: sku.trim(),
        barcode,
        name: name.trim(),
        baseUnit: baseUnit.trim(),
        units: [
          {
            unitName: baseUnit.trim(),
            conversionRate: 1,
            salePrice,
            barcode,
            isDefault: true,
          },
        ],
      });
      toast.success(`Đã tạo sản phẩm "${name.trim()}"`);
      onCreated(result.data);
      onClose();
    } catch {
      toast.error('Không thể tạo sản phẩm. Kiểm tra lại thông tin.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
        <div className="flex items-center gap-2 px-5 py-4 border-b bg-blue-50">
          <PackagePlus className="h-5 w-5 text-blue-600" />
          <span className="font-semibold text-blue-900">Tạo sản phẩm nhanh</span>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3">
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-center">
            <p className="text-xs text-amber-700">Barcode không tìm thấy</p>
            <p className="font-mono font-bold text-amber-900 tracking-wide">{barcode}</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Mã SKU *</Label>
              <Input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Mã sản phẩm"
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Đơn vị tính *</Label>
              <Input
                value={baseUnit}
                onChange={(e) => setBaseUnit(e.target.value)}
                placeholder="Cái, Hộp, Kg..."
                className="h-9"
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Tên sản phẩm *</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nhập tên sản phẩm"
              className="h-9"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Giá bán *</Label>
              <Input
                type="number"
                min={0}
                value={salePrice || ''}
                onChange={(e) => setSalePrice(Number(e.target.value))}
                placeholder="0"
                className="h-9"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Giá vốn</Label>
              <Input
                type="number"
                min={0}
                value={costPrice || ''}
                onChange={(e) => setCostPrice(Number(e.target.value))}
                placeholder="0"
                className="h-9"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Huỷ
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              disabled={!name.trim() || !sku.trim() || salePrice <= 0 || createProduct.isPending}
            >
              {createProduct.isPending ? 'Đang tạo...' : 'Tạo & thêm vào giỏ'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
