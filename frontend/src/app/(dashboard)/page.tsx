'use client';

import { useEffect, useState } from 'react';
import {
  ShoppingCart,
  TrendingUp,
  TrendingDown,
  Package,
  DollarSign,
  AlertTriangle,
  Clock,
} from 'lucide-react';
import { useSalesToday, useSales } from '@/hooks/use-sales';
import { useLowStock } from '@/hooks/use-inventory';
import { useDebtSummary } from '@/hooks/use-debts';
import { useRevenue, useTopProducts } from '@/hooks/use-reports';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { Inventory, Product, Sale } from '@/types';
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
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type InventoryWithProduct = Inventory & { product?: Product };

const REFETCH_INTERVAL = 30000;

function formatAmount(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

function timeAgo(dateStr: string): string {
  const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diff < 60) return `${diff}s trước`;
  if (diff < 3600) return `${Math.floor(diff / 60)}p trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h trước`;
  return `${Math.floor(diff / 86400)}d trước`;
}

interface KpiCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  description?: string;
  loading?: boolean;
  iconColor?: string;
  iconBg?: string;
  trend?: number | null;
}

function KpiCard({
  title,
  value,
  icon: Icon,
  description,
  loading,
  iconColor = 'text-blue-600',
  iconBg = 'bg-blue-100',
  trend,
}: KpiCardProps) {
  return (
    <div className="bg-card rounded-[10px] border border-border p-4 shadow-sm">
      <div className="flex items-start justify-between mb-2">
        <span className="text-xs font-medium text-muted-foreground">{title}</span>
        <div className={`w-8 h-8 rounded-[7px] ${iconBg} flex items-center justify-center flex-shrink-0`}>
          <Icon className={`w-4 h-4 ${iconColor}`} />
        </div>
      </div>
      {loading ? (
        <Skeleton className="h-7 w-28" />
      ) : (
        <p className="text-2xl font-extrabold text-foreground truncate">{value}</p>
      )}
      <div className="flex items-center gap-2 mt-1">
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {trend !== null && trend !== undefined && !loading && (
          <span className={`text-xs font-medium flex items-center gap-0.5 ${trend >= 0 ? 'text-green-600' : 'text-red-500'}`}>
            {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {Math.abs(trend).toFixed(0)}% so hôm qua
          </span>
        )}
      </div>
    </div>
  );
}

function LiveClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const dateStr = now.toLocaleDateString('vi-VN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeStr = now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  return (
    <div className="text-right">
      <p className="text-base font-semibold text-foreground flex items-center gap-1 justify-end">
        <Clock className="w-4 h-4 text-muted-foreground" />
        {timeStr}
      </p>
      <p className="text-xs text-muted-foreground mt-0.5">{dateStr}</p>
    </div>
  );
}

export default function DashboardPage() {
  // Clock is isolated in LiveClock component to prevent full re-render

  // Today data
  const { data: salesTodayRes, isLoading: salesLoading } = useSalesToday(
    { limit: 100 },
    { refetchInterval: REFETCH_INTERVAL },
  );
  const { data: lowStockRes, isLoading: lowStockLoading } = useLowStock(
    { limit: 10 },
    { refetchInterval: REFETCH_INTERVAL },
  );
  const { data: debtSummaryRes, isLoading: debtLoading } = useDebtSummary(
    undefined,
    { refetchInterval: REFETCH_INTERVAL },
  );

  // Yesterday date range
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yDateStr = yesterday.toISOString().split('T')[0];

  const { data: salesYesterdayRes } = useSales(
    { fromDate: yDateStr, toDate: yDateStr, limit: 100 },
    { refetchInterval: REFETCH_INTERVAL },
  );

  // 7-day revenue chart
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const chartFromDate = sevenDaysAgo.toISOString().split('T')[0];
  const chartToDate = new Date().toISOString().split('T')[0];

  const { data: revenueData, isLoading: revenueLoading } = useRevenue(
    { dateFrom: chartFromDate, dateTo: chartToDate, groupBy: 'day' },
    { refetchInterval: REFETCH_INTERVAL },
  );

  // Top products today
  const todayDateStr = new Date().toISOString().split('T')[0];
  const { data: topProductsRes, isLoading: topProductsLoading } = useTopProducts(
    { dateFrom: todayDateStr, dateTo: todayDateStr, limit: 5 },
    { refetchInterval: REFETCH_INTERVAL },
  );

  const sales = salesTodayRes?.data?.data ?? [];
  const lowStockItems = (lowStockRes?.data?.data ?? []) as InventoryWithProduct[];
  const debtSummary = debtSummaryRes?.data;
  const salesYesterday = salesYesterdayRes?.data?.data ?? [];
  const revenueChartData = revenueData?.data ?? [];
  const topProducts = topProductsRes?.data ?? [];

  const revenueToday = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const profitToday = sales.reduce((sum, s) => sum + s.profit, 0);
  const orderCount = sales.length;
  const itemsSold = sales.reduce(
    (sum, s) => sum + (s.items?.reduce((a, i) => a + i.quantity, 0) ?? 0),
    0,
  );

  const revenueYesterday = salesYesterday.reduce((sum, s) => sum + s.totalAmount, 0);
  const profitYesterday = salesYesterday.reduce((sum, s) => sum + s.profit, 0);
  const ordersYesterday = salesYesterday.length;

  function calcTrend(today: number, yesterday: number): number | null {
    if (yesterday === 0) return null;
    return ((today - yesterday) / yesterday) * 100;
  }

  const recentSales = [...sales]
    .sort((a, b) => new Date(b.soldAt ?? b.createdAt).getTime() - new Date(a.soldAt ?? a.createdAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between flex-wrap gap-2">
        <div>
          <h2 className="text-xl font-bold text-foreground">Tổng quan hôm nay</h2>
          <p className="text-sm text-muted-foreground mt-0.5">Tự động cập nhật mỗi 30 giây</p>
        </div>
        <LiveClock />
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
          trend={calcTrend(revenueToday, revenueYesterday)}
        />
        <KpiCard
          title="Lợi nhuận hôm nay"
          value={formatCurrency(profitToday)}
          icon={TrendingUp}
          loading={salesLoading}
          iconColor="text-green-600"
          iconBg="bg-green-50"
          trend={calcTrend(profitToday, profitYesterday)}
        />
        <KpiCard
          title="Số đơn hàng"
          value={formatNumber(orderCount)}
          icon={ShoppingCart}
          loading={salesLoading}
          iconColor="text-purple-600"
          iconBg="bg-purple-50"
          description="Đơn đã hoàn thành"
          trend={calcTrend(orderCount, ordersYesterday)}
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

      {/* Revenue chart 7 days */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Biểu đồ doanh thu 7 ngày</CardTitle>
        </CardHeader>
        <CardContent>
          {revenueLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : revenueChartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              Không có dữ liệu
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={revenueChartData} margin={{ top: 4, right: 16, bottom: 4, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="period"
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v: string) => v.slice(5)}
                />
                <YAxis tickFormatter={formatAmount} tick={{ fontSize: 11 }} width={45} />
                <Tooltip
                  formatter={(value: number) => [formatCurrency(value), 'Doanh thu']}
                  labelFormatter={(label: string) =>
                    new Date(label).toLocaleDateString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                    })
                  }
                />
                <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent sales */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-purple-500" />
              Đơn hàng gần đây
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {salesLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : recentSales.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Chưa có đơn hàng nào hôm nay
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã đơn</TableHead>
                    <TableHead>Khách hàng</TableHead>
                    <TableHead className="text-right">Tổng tiền</TableHead>
                    <TableHead className="text-right">Thời gian</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentSales.map((sale: Sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium text-xs text-muted-foreground">
                        {sale.code}
                      </TableCell>
                      <TableCell className="max-w-[120px] truncate text-sm">
                        {sale.customer?.name ?? 'Khách lẻ'}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-sm">
                        {formatCurrency(sale.totalAmount)}
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground">
                        {timeAgo(sale.soldAt ?? sale.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Top products today */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="w-4 h-4 text-orange-500" />
              Sản phẩm bán chạy hôm nay
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {topProductsLoading ? (
              <div className="p-4 space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : topProducts.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Chưa có dữ liệu
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>#</TableHead>
                    <TableHead>Sản phẩm</TableHead>
                    <TableHead className="text-right">SL bán</TableHead>
                    <TableHead className="text-right">Doanh thu</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topProducts.map((p, i) => (
                    <TableRow key={p.productId}>
                      <TableCell className="text-muted-foreground text-sm w-8">{i + 1}</TableCell>
                      <TableCell className="font-medium max-w-[160px] truncate text-sm">
                        {p.productName}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary" className="text-xs">
                          {formatNumber(p.totalQuantity)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-sm text-blue-600 font-medium">
                        {formatCurrency(p.totalRevenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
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
              <div className="p-6 text-center text-sm text-muted-foreground">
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
                      <TableCell className="text-right text-muted-foreground text-sm">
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
                  <p className="text-sm font-medium text-foreground">Khách hàng nợ</p>
                  <p className="text-base font-bold text-red-600">
                    {formatCurrency(debtSummary.totalCustomerDebt)}
                  </p>
                </div>
                <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                  <p className="text-sm font-medium text-foreground">Nợ nhà cung cấp</p>
                  <p className="text-base font-bold text-amber-600">
                    {formatCurrency(debtSummary.totalSupplierDebt)}
                  </p>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg border">
                  <p className="text-sm font-semibold text-foreground">Công nợ ròng</p>
                  <p className="text-base font-bold text-foreground">
                    {formatCurrency(debtSummary.netDebt)}
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground">
                Không có dữ liệu công nợ
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
