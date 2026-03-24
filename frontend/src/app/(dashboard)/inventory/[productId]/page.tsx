'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useProduct } from '@/hooks/use-products';
import { useProductInventory, useInventoryTransactions } from '@/hooks/use-inventory';
import { formatCurrency, formatNumber, formatDateTime } from '@/lib/utils';

const TRANSACTION_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  PURCHASE_IN: { label: 'Nhập hàng', color: 'bg-blue-100 text-blue-700' },
  SALE_OUT: { label: 'Bán hàng', color: 'bg-green-100 text-green-700' },
  RETURN_IN: { label: 'Trả hàng vào', color: 'bg-purple-100 text-purple-700' },
  RETURN_OUT: { label: 'Trả hàng ra', color: 'bg-orange-100 text-orange-700' },
  ADJUSTMENT_IN: { label: 'Điều chỉnh tăng', color: 'bg-teal-100 text-teal-700' },
  ADJUSTMENT_OUT: { label: 'Điều chỉnh giảm', color: 'bg-red-100 text-red-700' },
};

export default function InventoryDetailPage() {
  const { productId } = useParams<{ productId: string }>();
  const { data: productData, isLoading: productLoading } = useProduct(productId);
  const { data: invData } = useProductInventory(productId);
  const { data: txData, isLoading: txLoading } = useInventoryTransactions({ productId });

  const product = productData?.data;
  const inventory = invData?.data;
  const transactions = (txData?.data?.data as any[]) ?? [];

  if (productLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!product) {
    return <div className="text-center py-16 text-gray-500">Không tìm thấy sản phẩm</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/inventory">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">Chi tiết tồn kho</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Thông tin sản phẩm</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">SKU</span>
              <span className="font-mono font-medium">{product.sku}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Tên sản phẩm</span>
              <span className="font-medium">{product.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Danh mục</span>
              <span>{product.category?.name ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Đơn vị gốc</span>
              <span>{product.baseUnit}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Tồn kho tối thiểu</span>
              <span>{formatNumber(product.minStock)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tình trạng tồn kho</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Tồn kho hiện tại</span>
              <span className="text-xl font-bold text-gray-900">
                {formatNumber(inventory?.quantity ?? 0)} {product.baseUnit}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Giá vốn trung bình</span>
              <span className="font-medium">{formatCurrency(inventory?.costPrice ?? 0)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Tổng giá trị tồn kho</span>
              <span className="font-bold text-blue-600">{formatCurrency(inventory?.totalCostValue ?? 0)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-500">Trạng thái</span>
              {(inventory?.quantity ?? 0) === 0
                ? <Badge variant="destructive">Hết hàng</Badge>
                : (inventory?.quantity ?? 0) < product.minStock
                  ? <Badge className="bg-yellow-500 hover:bg-yellow-600">Sắp hết</Badge>
                  : <Badge className="bg-green-500 hover:bg-green-600">Còn hàng</Badge>
              }
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Lịch sử giao dịch kho</CardTitle>
        </CardHeader>
        <CardContent>
          {txLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-gray-500">
                    <th className="pb-3 pr-4 font-medium">Ngày</th>
                    <th className="pb-3 pr-4 font-medium">Loại</th>
                    <th className="pb-3 pr-4 font-medium text-right">SL thay đổi</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tồn trước</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tồn sau</th>
                    <th className="pb-3 pr-4 font-medium text-right">Giá vốn</th>
                    <th className="pb-3 font-medium">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-gray-400">Chưa có giao dịch nào</td>
                    </tr>
                  ) : transactions.map((tx: any) => {
                    const typeInfo = TRANSACTION_TYPE_LABELS[tx.transactionType] ?? { label: tx.transactionType, color: 'bg-gray-100 text-gray-700' };
                    return (
                      <tr key={tx.id} className="hover:bg-gray-50">
                        <td className="py-3 pr-4 text-gray-500">{formatDateTime(tx.createdAt)}</td>
                        <td className="py-3 pr-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${typeInfo.color}`}>
                            {typeInfo.label}
                          </span>
                        </td>
                        <td className={`py-3 pr-4 text-right font-medium ${tx.quantityChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {tx.quantityChange > 0 ? '+' : ''}{formatNumber(tx.quantityChange)}
                        </td>
                        <td className="py-3 pr-4 text-right text-gray-500">{formatNumber(tx.quantityBefore)}</td>
                        <td className="py-3 pr-4 text-right font-medium">{formatNumber(tx.quantityAfter)}</td>
                        <td className="py-3 pr-4 text-right text-gray-500">{formatCurrency(tx.unitCost)}</td>
                        <td className="py-3 text-gray-500 text-xs">{tx.note ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
