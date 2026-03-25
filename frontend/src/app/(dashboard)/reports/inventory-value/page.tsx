'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { useInventoryValueReport } from '@/hooks/use-reports';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { downloadExcel } from '@/lib/download';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

export default function InventoryValueReportPage() {
  const { data, isLoading } = useInventoryValueReport();
  const report = data?.data;
  const categories = report?.categories ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Báo cáo giá trị tồn kho</h1>
        <Button
          variant="outline"
          onClick={() => downloadExcel('/reports/export/inventory', 'ton-kho')}
        >
          <Download className="h-4 w-4 mr-2" />
          Xuất Excel
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Tổng giá trị tồn kho</p>
              <p className="text-3xl font-bold text-blue-600 mt-2">{formatCurrency(report?.totalCostValue ?? 0)}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Tổng số sản phẩm có hàng</p>
              <p className="text-3xl font-bold text-foreground mt-2">{formatNumber(report?.totalProducts ?? 0)}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Phân bổ theo danh mục</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : categories.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-muted-foreground">Không có dữ liệu</div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="totalValue"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                  >
                    {categories.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Chi tiết theo danh mục</CardTitle></CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">Danh mục</th>
                      <th className="pb-3 pr-4 font-medium text-right">Số SP</th>
                      <th className="pb-3 font-medium text-right">Giá trị</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {categories.length === 0 ? (
                      <tr><td colSpan={3} className="py-6 text-center text-muted-foreground">Không có dữ liệu</td></tr>
                    ) : categories.map((cat, i) => (
                      <tr key={i} className="hover:bg-muted">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                            {cat.categoryName}
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">{formatNumber(cat.productCount)}</td>
                        <td className="py-3 text-right font-medium text-blue-600">{formatCurrency(cat.totalValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                  {categories.length > 0 && (
                    <tfoot>
                      <tr className="border-t">
                        <td className="pt-3 font-medium text-foreground">Tổng cộng</td>
                        <td className="pt-3 text-right text-muted-foreground">{formatNumber(report?.totalProducts ?? 0)}</td>
                        <td className="pt-3 text-right font-bold text-blue-600">{formatCurrency(report?.totalCostValue ?? 0)}</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
