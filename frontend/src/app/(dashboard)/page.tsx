'use client';

import {
  ShoppingCart,
  TrendingUp,
  Package,
  DollarSign,
  AlertTriangle,
} from 'lucide-react';
import { useSalesToday } from '@/hooks/use-sales';
import { useLowStock } from '@/hooks/use-inventory';
import { useDebtSummary } from '@/hooks/use-debts';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { Inventory, Product } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

type InventoryWithProduct = Inventory & { product?: Product };

interface KpiCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  description?: string;
  loading?: boolean;
  iconColor?: string;
  iconBg?: string;
}

function KpiCard({ title, value, icon: Icon, description, loading, iconColor = 'text-blue-600', iconBg = 'bg-blue-50' }: KpiCardProps) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <p className="text-sm text-gray-500 mb-1">{title}</p>
            {loading ? (
              <Skeleton className="h-7 w-28 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-gray-900 truncate">{value}</p>
            )}
            {description && (
              <p className="text-xs text-gray-400 mt-1">{description}</p>
            )}
          </div>
          <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center flex-shrink-0 ml-3`}>
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const { data: salesTodayRes, isLoading: salesLoading } = useSalesToday({ limit: 100 });
  const { data: lowStockRes, isLoading: lowStockLoading } = useLowStock({ limit: 10 });
  const { data: debtSummaryRes, isLoading: debtLoading } = useDebtSummary();

  const sales = salesTodayRes?.data?.data ?? [];
  const lowStockItems = (lowStockRes?.data?.data ?? []) as InventoryWithProduct[];
  const debtSummary = debtSummaryRes?.data;

  const revenueToday = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const profitToday = sales.reduce((sum, s) => sum + s.profit, 0);
  const orderCount = sales.length;
  const itemsSold = sales.reduce(
    (sum, s) => sum + (s.items?.reduce((a, i) => a + i.quantity, 0) ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-gray-900">Tổng quan hôm nay</h2>
        <p className="text-sm text-gray-500 mt-0.5">Dữ liệu được cập nhật theo thời gian thực</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title="Doanh thu hôm nay"
          value={formatCurrency(revenueToday)}
          icon={DollarSign}
          loading={salesLoading}
          iconColor="text-blue-600"
          iconBg="bg-blue-50"
        />
        <KpiCard
          title="Lợi nhuận hôm nay"
          value={formatCurrency(profitToday)}
          icon={TrendingUp}
          loading={salesLoading}
          iconColor="text-green-600"
          iconBg="bg-green-50"
        />
        <KpiCard
          title="Số đơn hàng"
          value={formatNumber(orderCount)}
          icon={ShoppingCart}
          loading={salesLoading}
          iconColor="text-purple-600"
          iconBg="bg-purple-50"
          description="Đơn đã hoàn thành"
        />
        <KpiCard
          title="Sản phẩm đã bán"
          value={formatNumber(itemsSold)}
          icon={Package}
          loading={salesLoading}
          iconColor="text-orange-600"
          iconBg="bg-orange-50"
          description="Tổng số lượng"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Low stock alerts */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Cảnh báo tồn kho thấp
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {lowStockLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : lowStockItems.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-400">
                Không có sản phẩm nào sắp hết hàng
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead className="text-right">Tồn kho</TableHead>
                    <TableHead className="text-right">Tối thiểu</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lowStockItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium max-w-[180px] truncate">
                        {item.product?.name ?? item.productId}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="destructive" className="text-xs">
                          {formatNumber(item.quantity)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-gray-500 text-sm">
                        {formatNumber(item.product?.minStock ?? 0)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Debt summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-red-500" />
              Tổng quan công nợ
            </CardTitle>
          </CardHeader>
          <CardContent>
            {debtLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : debtSummary ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-700">Khách hàng nợ</p>
                  <p className="text-base font-bold text-red-600">
                    {formatCurrency(debtSummary.totalCustomerDebt)}
                  </p>
                </div>
                <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                  <p className="text-sm font-medium text-gray-700">Nợ nhà cung cấp</p>
                  <p className="text-base font-bold text-amber-600">
                    {formatCurrency(debtSummary.totalSupplierDebt)}
                  </p>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border">
                  <p className="text-sm font-semibold text-gray-700">Công nợ ròng</p>
                  <p className="text-base font-bold text-gray-900">
                    {formatCurrency(debtSummary.netDebt)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-gray-400">
                Không có dữ liệu công nợ
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
