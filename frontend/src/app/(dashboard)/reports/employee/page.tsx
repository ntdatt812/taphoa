'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useEmployeePerformance } from '@/hooks/use-reports';
import { formatCurrency, formatNumber } from '@/lib/utils';

const ROLE_LABELS: Record<string, string> = {
  OWNER: 'Chủ cửa hàng',
  CASHIER: 'Thu ngân',
  STOCK_KEEPER: 'Thủ kho',
  ACCOUNTANT: 'Kế toán',
};

const ROLE_COLORS: Record<string, string> = {
  OWNER: 'bg-purple-100 text-purple-700',
  CASHIER: 'bg-blue-100 text-blue-700',
  STOCK_KEEPER: 'bg-yellow-100 text-yellow-700',
  ACCOUNTANT: 'bg-green-100 text-green-700',
};

function formatAmount(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

interface EmployeeRow {
  userId: string;
  fullName: string;
  role: string;
  orderCount: number;
  totalRevenue: number;
  totalProfit: number;
  avgOrderValue: number;
}

export default function EmployeePerformancePage() {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = today.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(firstDay);
  const [toDate, setToDate] = useState(lastDay);

  const { data, isLoading } = useEmployeePerformance({ dateFrom: fromDate, dateTo: toDate });
  const rows: EmployeeRow[] = data?.data ?? [];

  const chartData = rows
    .filter((r) => r.orderCount > 0)
    .map((r) => ({ name: r.fullName, revenue: r.totalRevenue, profit: r.totalProfit }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Hiệu suất nhân viên</h1>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Từ ngày</Label>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="w-[140px]"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Đến ngày</Label>
          <Input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="w-[140px]"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Doanh thu theo nhân viên</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : chartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-muted-foreground">Không có dữ liệu</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={chartData} margin={{ top: 5, right: 20, bottom: 40, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-20} textAnchor="end" />
                <YAxis tickFormatter={formatAmount} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatCurrency(value),
                    name === 'revenue' ? 'Doanh thu' : 'Lợi nhuận',
                  ]}
                />
                <Bar dataKey="revenue" fill="#3b82f6" name="revenue" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" fill="#10b981" name="profit" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Chi tiết nhân viên</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Nhân viên</th>
                  <th className="pb-3 pr-4 font-medium">Vai trò</th>
                  <th className="pb-3 pr-4 font-medium text-right">Số đơn</th>
                  <th className="pb-3 pr-4 font-medium text-right">Doanh thu</th>
                  <th className="pb-3 pr-4 font-medium text-right">Lợi nhuận</th>
                  <th className="pb-3 font-medium text-right">TB/đơn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground">
                      <Skeleton className="h-4 w-full" />
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-muted-foreground">Không có dữ liệu</td>
                  </tr>
                ) : (
                  rows.map((r) => (
                    <tr key={r.userId} className="hover:bg-muted">
                      <td className="py-3 pr-4 font-medium">{r.fullName}</td>
                      <td className="py-3 pr-4">
                        <Badge className={ROLE_COLORS[r.role] ?? 'bg-muted text-foreground'}>
                          {ROLE_LABELS[r.role] ?? r.role}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 text-right">{formatNumber(r.orderCount)}</td>
                      <td className="py-3 pr-4 text-right text-blue-600">{formatCurrency(r.totalRevenue)}</td>
                      <td className="py-3 pr-4 text-right text-green-600">{formatCurrency(r.totalProfit)}</td>
                      <td className="py-3 text-right text-foreground">{formatCurrency(r.avgOrderValue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
