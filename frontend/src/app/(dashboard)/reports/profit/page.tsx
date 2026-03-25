'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useProfit } from '@/hooks/use-reports';
import { formatCurrency } from '@/lib/utils';
import { RevenueData } from '@/types';

function formatAmount(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
  return String(value);
}

export default function ProfitReportPage() {
  const today = new Date();
  const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = today.toISOString().split('T')[0];

  const [fromDate, setFromDate] = useState(firstDay);
  const [toDate, setToDate] = useState(lastDay);

  const { data, isLoading } = useProfit({ fromDate, toDate });
  const profits: RevenueData[] = data?.data ?? [];

  const totalRevenue = profits.reduce((s, r) => s + r.revenue, 0);
  const totalCost = profits.reduce((s, r) => s + r.cost, 0);
  const totalProfit = profits.reduce((s, r) => s + r.profit, 0);
  const margin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : '0';

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Báo cáo lợi nhuận</h1>

      <div className="flex flex-wrap gap-3 items-end">
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Từ ngày</Label>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-[140px]" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-muted-foreground">Đến ngày</Label>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-[140px]" />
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
            <p className="text-xs text-muted-foreground">Giá vốn hàng bán</p>
            <p className="text-xl font-bold text-foreground mt-1">{formatCurrency(totalCost)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Lãi gộp</p>
            <p className="text-xl font-bold text-green-600 mt-1">{formatCurrency(totalProfit)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Biên lợi nhuận</p>
            <p className="text-xl font-bold text-purple-600 mt-1">{margin}%</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Biểu đồ lợi nhuận</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-72 w-full" />
          ) : profits.length === 0 ? (
            <div className="h-72 flex items-center justify-center text-muted-foreground">Không có dữ liệu</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={profits} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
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
                <Bar dataKey="revenue" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cost" fill="#9ca3af" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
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
                  <th className="pb-3 pr-4 font-medium text-right">Lãi gộp</th>
                  <th className="pb-3 font-medium text-right">Biên LN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {profits.length === 0 ? (
                  <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Không có dữ liệu</td></tr>
                ) : profits.map((r) => {
                  const m = r.revenue > 0 ? ((r.profit / r.revenue) * 100).toFixed(1) : '0';
                  return (
                    <tr key={r.period} className="hover:bg-muted">
                      <td className="py-3 pr-4 font-medium">{r.period}</td>
                      <td className="py-3 pr-4 text-right text-blue-600">{formatCurrency(r.revenue)}</td>
                      <td className="py-3 pr-4 text-right text-muted-foreground">{formatCurrency(r.cost)}</td>
                      <td className="py-3 pr-4 text-right text-green-600 font-medium">{formatCurrency(r.profit)}</td>
                      <td className="py-3 text-right">
                        <span className={parseFloat(m) >= 20 ? 'text-green-600 font-medium' : 'text-muted-foreground'}>{m}%</span>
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
