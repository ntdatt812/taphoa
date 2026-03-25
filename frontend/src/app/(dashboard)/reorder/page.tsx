'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { PackageSearch, ShoppingCart, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useReorderSuggestions, useGeneratePO } from '@/hooks/use-reorder';
import { useSuppliers } from '@/hooks/use-suppliers';
import { ReorderSuggestion } from '@/services/reorder.service';

interface RowState {
  selected: boolean;
  quantity: number;
  unitPrice: number;
}

export default function ReorderPage() {
  const { data, isLoading } = useReorderSuggestions();
  const { data: suppliersData } = useSuppliers({ limit: 100 });
  const generatePO = useGeneratePO();

  const suggestions: ReorderSuggestion[] = data?.data ?? [];
  const suppliers = suppliersData?.data?.data ?? [];

  const [rows, setRows] = React.useState<Record<string, RowState>>({});
  const [supplierId, setSupplierId] = React.useState('');

  // Initialise rows when suggestions load
  React.useEffect(() => {
    if (suggestions.length === 0) return;
    const initial: Record<string, RowState> = {};
    for (const s of suggestions) {
      if (!rows[s.productId]) {
        initial[s.productId] = {
          selected: true,
          quantity: s.suggestedQty > 0 ? s.suggestedQty : 1,
          unitPrice: 0,
        };
      }
    }
    if (Object.keys(initial).length > 0) {
      setRows((prev) => ({ ...initial, ...prev }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [suggestions.length]);

  const selectedItems = suggestions.filter(
    (s) => rows[s.productId]?.selected && s.defaultUnitId,
  );

  const handleGenerate = async () => {
    if (!supplierId) {
      toast.error('Vui lòng chọn nhà cung cấp');
      return;
    }
    if (selectedItems.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 sản phẩm');
      return;
    }

    try {
      const result = await generatePO.mutateAsync({
        supplierId,
        items: selectedItems.map((s) => ({
          productId: s.productId,
          productUnitId: s.defaultUnitId!,
          quantity: rows[s.productId]?.quantity ?? s.suggestedQty,
          unitPrice: rows[s.productId]?.unitPrice ?? 0,
        })),
      });
      toast.success(`Đã tạo đơn nhập hàng ${result.data?.code ?? ''}!`);
    } catch {
      toast.error('Tạo đơn nhập hàng thất bại');
    }
  };

  const updateRow = (productId: string, patch: Partial<RowState>) => {
    setRows((prev) => ({
      ...prev,
      [productId]: { ...prev[productId], ...patch },
    }));
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <PackageSearch className="h-6 w-6 text-orange-500" />
        <h1 className="text-2xl font-bold text-foreground">Đề xuất nhập hàng</h1>
      </div>

      {suggestions.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 gap-3 text-muted-foreground">
            <PackageSearch className="h-12 w-12 opacity-30" />
            <p>Tất cả sản phẩm đều đủ hàng. Không có đề xuất nhập thêm.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-orange-600">
                <AlertTriangle className="h-5 w-5" />
                {suggestions.length} sản phẩm dưới mức tồn kho tối thiểu
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted border-b">
                    <tr>
                      <th className="px-4 py-3 text-left w-10">
                        <input
                          type="checkbox"
                          checked={selectedItems.length === suggestions.filter((s) => s.defaultUnitId).length}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setRows((prev) => {
                              const next = { ...prev };
                              for (const s of suggestions) {
                                if (next[s.productId]) next[s.productId] = { ...next[s.productId], selected: checked };
                              }
                              return next;
                            });
                          }}
                          className="rounded w-4 h-4"
                        />
                      </th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">Sản phẩm</th>
                      <th className="px-4 py-3 text-left font-medium text-muted-foreground">SKU</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">Tồn hiện tại</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">Tồn tối thiểu</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground w-28">SL đề xuất</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground w-32">Đơn giá NK</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {suggestions.map((s) => {
                      const row = rows[s.productId];
                      return (
                        <tr key={s.productId} className="hover:bg-muted/50">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={row?.selected ?? false}
                              disabled={!s.defaultUnitId}
                              onChange={(e) => updateRow(s.productId, { selected: e.target.checked })}
                              className="rounded w-4 h-4"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium">{s.productName}</div>
                            {s.defaultUnitName && (
                              <div className="text-xs text-muted-foreground">{s.defaultUnitName}</div>
                            )}
                            {!s.defaultUnitId && (
                              <div className="text-xs text-red-500">Chưa có đơn vị cơ bản</div>
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{s.sku}</td>
                          <td className="px-4 py-3 text-right">
                            <span className={s.currentQty <= 0 ? 'text-red-600 font-semibold' : 'text-orange-500 font-semibold'}>
                              {s.currentQty}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-muted-foreground">{s.minStock}</td>
                          <td className="px-4 py-3">
                            <Input
                              type="number"
                              min={1}
                              value={row?.quantity ?? s.suggestedQty}
                              onChange={(e) => {
                                const v = parseInt(e.target.value, 10);
                                if (!isNaN(v) && v > 0) updateRow(s.productId, { quantity: v });
                              }}
                              className="h-7 w-24 text-right text-sm tabular-nums px-2 ml-auto"
                              disabled={!row?.selected}
                            />
                          </td>
                          <td className="px-4 py-3">
                            <Input
                              type="number"
                              min={0}
                              value={row?.unitPrice ?? 0}
                              onChange={(e) => {
                                const v = parseInt(e.target.value, 10);
                                if (!isNaN(v) && v >= 0) updateRow(s.productId, { unitPrice: v });
                              }}
                              className="h-7 w-28 text-right text-sm tabular-nums px-2 ml-auto"
                              disabled={!row?.selected}
                              placeholder="0"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Generate PO */}
          <Card>
            <CardHeader><CardTitle>Tạo đơn nhập hàng</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2 max-w-sm">
                <Label htmlFor="supplier">Nhà cung cấp *</Label>
                <select
                  id="supplier"
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="">-- Chọn nhà cung cấp --</option>
                  {suppliers.map((s: { id: string; name: string }) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-4">
                <Button
                  onClick={handleGenerate}
                  disabled={generatePO.isPending || selectedItems.length === 0}
                  className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {generatePO.isPending ? (
                    <div className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <ShoppingCart className="h-4 w-4" />
                  )}
                  Tạo đơn nhập hàng ({selectedItems.length} sản phẩm)
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
