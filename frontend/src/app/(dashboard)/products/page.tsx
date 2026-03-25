'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Pencil, Search, PowerOff } from 'lucide-react';
import { toast } from 'sonner';
import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { Skeleton } from '@/components/ui/skeleton';
import { useProducts, useDeactivateProduct } from '@/hooks/use-products';
import { useCategories } from '@/hooks/use-categories';
import { Product } from '@/types';
import { formatCurrency, formatNumber } from '@/lib/utils';

function StockBadge({ product }: { product: Product }) {
  const qty = product.inventory?.quantity ?? 0;
  if (qty === 0) return <Badge variant="destructive">Hết hàng</Badge>;
  if (qty < product.minStock) return <Badge className="bg-yellow-500 hover:bg-yellow-600">Sắp hết</Badge>;
  return <Badge className="bg-green-500 hover:bg-green-600">Còn hàng</Badge>;
}

export default function ProductsPage() {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isActive, setIsActive] = useState('');
  const [page, setPage] = useState(1);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);

  const { data, isLoading } = useProducts({
    search: search || undefined,
    categoryId: categoryId || undefined,
    isActive: isActive === '' ? undefined : isActive === 'true',
    page,
    limit: 20,
  });

  const { data: catData } = useCategories();
  const deactivate = useDeactivateProduct();

  const products = data?.data?.data ?? [];
  const meta = data?.data?.meta;
  const categories = catData?.data ?? [];

  const handleDeactivate = async () => {
    if (!deactivateId) return;
    try {
      await deactivate.mutateAsync(deactivateId);
      toast.success('Đã vô hiệu hoá sản phẩm');
    } catch {
      toast.error('Có lỗi xảy ra');
    } finally {
      setDeactivateId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Sản phẩm</h1>
        <Link href="/products/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Thêm mới
          </Button>
        </Link>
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
            <Select value={isActive} onValueChange={(v) => { setIsActive(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="true">Đang hoạt động</SelectItem>
                <SelectItem value="false">Vô hiệu hoá</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">SKU</th>
                    <th className="pb-3 pr-4 font-medium">Tên sản phẩm</th>
                    <th className="pb-3 pr-4 font-medium">Danh mục</th>
                    <th className="pb-3 pr-4 font-medium">Đơn vị gốc</th>
                    <th className="pb-3 pr-4 font-medium text-right">Giá bán</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tồn kho</th>
                    <th className="pb-3 pr-4 font-medium">Trạng thái</th>
                    <th className="pb-3 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        Không có sản phẩm nào
                      </td>
                    </tr>
                  ) : products.map((p: Product) => {
                    const defaultUnit = p.units?.find(u => u.isDefault);
                    return (
                      <tr key={p.id} className="hover:bg-muted">
                        <td className="py-3 pr-4 font-mono text-xs text-foreground">{p.sku}</td>
                        <td className="py-3 pr-4 font-medium">{p.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{p.category?.name ?? '—'}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{p.baseUnit}</td>
                        <td className="py-3 pr-4 text-right">
                          {defaultUnit ? formatCurrency(defaultUnit.salePrice) : '—'}
                        </td>
                        <td className="py-3 pr-4 text-right">
                          {formatNumber(p.inventory?.quantity ?? 0)}
                        </td>
                        <td className="py-3 pr-4">
                          <StockBadge product={p} />
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Link href={`/products/${p.id}/edit`}>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Pencil className="w-3.5 h-3.5" />
                              </Button>
                            </Link>
                            {p.isActive && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-500 hover:text-red-700"
                                onClick={() => setDeactivateId(p.id)}
                              >
                                <PowerOff className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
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
              <p className="text-sm text-muted-foreground">
                Tổng {meta.total} sản phẩm
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage(p => p - 1)}
                >
                  Trước
                </Button>
                <span className="flex items-center text-sm px-2">
                  {page} / {meta.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage(p => p + 1)}
                >
                  Sau
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deactivateId} onOpenChange={() => setDeactivateId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Vô hiệu hoá sản phẩm?</AlertDialogTitle>
            <AlertDialogDescription>
              Sản phẩm sẽ không hiển thị trong danh sách bán hàng. Bạn có thể kích hoạt lại sau.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeactivate}
              className="bg-red-600 hover:bg-red-700"
            >
              Vô hiệu hoá
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
