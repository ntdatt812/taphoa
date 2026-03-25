'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Download } from 'lucide-react';
import { useRevenue } from '@/hooks/use-reports';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { downloadExcel } from '@/lib/download';
import { RevenueData } from '@/types';

function formatAmount(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

export default function RevenueReportPage() {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = today.toISOString().split('T')[0];

  const [dateFrom, setDateFrom] = useState(firstDay);
  const [dateTo, setDateTo] = useState(lastDay);
  const [groupBy, setGroupBy] = useState<'day' | 'week' | 'month'>('day');

  const { data, isLoading } = useRevenue({ dateFrom, dateTo, groupBy });
  const revenues: RevenueData[] = data?.data ?? [];

  const totalRevenue = revenues.reduce((s, r) => s + r.revenue, 0);
  const totalCost = revenues.reduce((s, r) => s + r.cost, 0);
  const totalProfit = revenues.reduce((s, r) => s + r.profit, 0);
  const totalOrders = revenues.reduce((s, r) => s + r.orderCount, 0);
  const margin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Báo cáo doanh thu</h1>
        <Button
          variant="outline"
          onClick={() => downloadExcel(`/reports/export/revenue?dateFrom=${dateFrom}&dateTo=${dateTo}`, 'bao-cao-doanh-thu')}
        >
          <Download className="h-4 w-4 mr-2" />
          Xuất Excel
        </Button>
      </div>

      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Từ ngày</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="w-[140px]" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Đến ngày</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="w-[140px]" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Nhóm theo</Label>
          <Select value={groupBy} onValueChange={(v) => setGroupBy(v as typeof groupBy)}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Ngày</SelectItem>
              <SelectItem value="week">Tuần</SelectItem>
              <SelectItem value="month">Tháng</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Doanh thu</p>
            <p className="text-xl font-bold text-blue-600 mt-1">{formatCurrency(totalRevenue)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Giá vốn</p>
            <p className="text-xl font-bold text-foreground mt-1">{formatCurrency(totalCost)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Lợi nhuận</p>
            <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(totalProfit)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Số đơn / Biên LN</p>
            <p className="text-xl font-bold text-foreground mt-1">{formatNumber(totalOrders)} <span className="text-sm text-green-500">({margin}%)</span></p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Biểu đồ doanh thu</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : revenues.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-muted-foreground">Không có dữ liệu</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={revenues} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={formatAmount} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: number, name: string) => [
                    formatCurrency(value),
                    name === 'revenue' ? 'Doanh thu' : name === 'cost' ? 'Giá vốn' : 'Lợi nhuận',
                  ]}
                />
                <Legend formatter={(v) => v === 'revenue' ? 'Doanh thu' : v === 'cost' ? 'Giá vốn' : 'Lợi nhuận'} />
                <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="cost" stroke="#6b7280" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="profit" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Chi tiết theo kỳ</CardTitle></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="pb-3 pr-4 font-medium">Kỳ</th>
                  <th className="pb-3 pr-4 font-medium text-right">Doanh thu</th>
                  <th className="pb-3 pr-4 font-medium text-right">Giá vốn</th>
                  <th className="pb-3 pr-4 font-medium text-right">Lợi nhuận</th>
                  <th className="pb-3 pr-4 font-medium text-right">Số đơn</th>
                  <th className="pb-3 font-medium text-right">Biên LN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {revenues.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">Không có dữ liệu</td></tr>
                ) : revenues.map((r) => {
                  const m = r.revenue > 0 ? ((r.profit / r.revenue) * 100).toFixed(1) : '0';
                  return (
                    <tr key={r.period} className="hover:bg-muted">
                      <td className="py-3 pr-4 font-medium">{r.period}</td>
                      <td className="py-3 pr-4 text-right text-blue-600">{formatCurrency(r.revenue)}</td>
                      <td className="py-3 pr-4 text-right text-muted-foreground">{formatCurrency(r.cost)}</td>
                      <td className="py-3 pr-4 text-right text-green-600">{formatCurrency(r.profit)}</td>
                      <td className="py-3 pr-4 text-right">{formatNumber(r.orderCount)}</td>
                      <td className="py-3 text-right">
                        <span className={parseFloat(m) >= 20 ? 'text-green-600' : 'text-muted-foreground'}>{m}%</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
