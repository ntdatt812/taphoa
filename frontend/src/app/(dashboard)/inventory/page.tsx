'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { useInventory, useInventoryValue } from '@/hooks/use-inventory';
import { useCategories } from '@/hooks/use-categories';
import { formatCurrency, formatNumber } from '@/lib/utils';

function StockBadge({ qty, minStock }: { qty: number; minStock: number }) {
  if (qty === 0) return <Badge variant="destructive">Hết hàng</Badge>;
  if (qty < minStock) return <Badge className="bg-yellow-500 hover:bg-yellow-600">Sắp hết</Badge>;
  return <Badge className="bg-green-500 hover:bg-green-600">Còn hàng</Badge>;
}

export default function InventoryPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useInventory({
    search: search || undefined,
    categoryId: categoryId || undefined,
    lowStock: lowStockOnly || undefined,
    page,
    limit: 20,
  });

  const { data: valueData } = useInventoryValue();
  const { data: catData } = useCategories();

  const items = data?.data?.data ?? [];
  const meta = data?.data?.meta;
  const categories = (catData?.data as any) ?? [];
  const totalValue = (valueData?.data as any)?.totalCostValue ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Tồn kho</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Tổng giá trị tồn kho</p>
            <p className="text-2xl font-bold text-foreground mt-1">{formatCurrency(totalValue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Tổng sản phẩm</p>
            <p className="text-2xl font-bold text-foreground mt-1">{formatNumber(meta?.total ?? 0)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground">Sắp hết / Hết hàng</p>
            <p className="text-2xl font-bold text-red-600 mt-1">
              {items.filter((i: any) => (i.quantity ?? 0) < (i.product?.minStock ?? 0)).length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Tìm SKU, tên sản phẩm..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={categoryId} onValueChange={(v) => { setCategoryId(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Danh mục" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả danh mục</SelectItem>
                {(Array.isArray(categories) ? categories : []).map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={lowStockOnly ? 'default' : 'outline'}
              size="sm"
              onClick={() => setLowStockOnly(!lowStockOnly)}
            >
              Sắp hết hàng
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">SKU</th>
                    <th className="pb-3 pr-4 font-medium">Tên sản phẩm</th>
                    <th className="pb-3 pr-4 font-medium">Đơn vị gốc</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tồn kho</th>
                    <th className="pb-3 pr-4 font-medium text-right">Giá vốn TB</th>
                    <th className="pb-3 pr-4 font-medium text-right">Giá trị</th>
                    <th className="pb-3 font-medium">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">Không có dữ liệu</td>
                    </tr>
                  ) : items.map((inv: any) => {
                    const product = inv.product ?? {};
                    const qty = inv.quantity ?? 0;
                    const costPrice = inv.costPrice ?? 0;
                    const totalCostValue = inv.totalCostValue ?? 0;
                    return (
                      <tr
                        key={inv.id}
                        className="hover:bg-muted cursor-pointer"
                        onClick={() => router.push(`/inventory/${inv.productId}`)}
                      >
                        <td className="py-3 pr-4 font-mono text-xs text-foreground">{product.sku}</td>
                        <td className="py-3 pr-4 font-medium">{product.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{product.baseUnit}</td>
                        <td className="py-3 pr-4 text-right font-medium">{formatNumber(qty)}</td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">{formatCurrency(costPrice)}</td>
                        <td className="py-3 pr-4 text-right font-medium">{formatCurrency(totalCostValue)}</td>
                        <td className="py-3">
                          <StockBadge qty={qty} minStock={product.minStock ?? 0} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Tổng {meta.total} sản phẩm</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trước</Button>
                <span className="flex items-center text-sm px-2">{page} / {meta.totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Sau</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
