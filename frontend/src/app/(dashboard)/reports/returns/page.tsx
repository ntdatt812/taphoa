'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { useQuery } from '@tanstack/react-query';
import { formatCurrency, formatNumber } from '@/lib/utils';
import { RotateCcw, TrendingDown, Package, AlertTriangle } from 'lucide-react';
import api from '@/lib/api';

function useReturnAnalytics(params?: { dateFrom?: string; dateTo?: string }) {
  return useQuery({
    queryKey: ['reports', 'return-analytics', params],
    queryFn: () => api.get('/reports/return-analytics', { params }).then((r) => r.data),
  });
}

export default function ReturnsReportPage() {
  const [dateFrom, setDateFrom] = React.useState(
    new Date(Date.now() - 90 * 86400000).toISOString().slice(0, 10),
  );
  const [dateTo, setDateTo] = React.useState(new Date().toISOString().slice(0, 10));

  const { data, isLoading } = useReturnAnalytics({ dateFrom, dateTo });
  const report = data?.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Phân tích trả hàng</h1>
      </div>

      <div className="flex gap-4 items-end">
        <div>
          <Label>Từ ngày</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
        </div>
        <div>
          <Label>Đến ngày</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Tỷ lệ trả hàng</CardTitle>
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{report.returnRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {report.returnedCount} / {report.totalCount} đơn
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Đơn trả hàng</CardTitle>
                <RotateCcw className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{report.returnedCount}</div>
                <p className="text-xs text-muted-foreground">trong kỳ</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Tổng đơn hàng</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{report.totalCount}</div>
                <p className="text-xs text-muted-foreground">trong kỳ</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                Top sản phẩm bị trả nhiều nhất
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report.topReturnedProducts?.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>#</TableHead>
                      <TableHead>Sản phẩm</TableHead>
                      <TableHead className="text-right">Số lần trả</TableHead>
                      <TableHead className="text-right">Tổng SL trả</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.topReturnedProducts.map(
                      (p: { productName: string; returnCount: number; totalQty: number }, i: number) => (
                        <TableRow key={i}>
                          <TableCell>
                            <Badge variant={i < 3 ? 'destructive' : 'secondary'}>{i + 1}</Badge>
                          </TableCell>
                          <TableCell className="font-medium">{p.productName}</TableCell>
                          <TableCell className="text-right">{p.returnCount}</TableCell>
                          <TableCell className="text-right">{formatNumber(p.totalQty)}</TableCell>
                        </TableRow>
                      ),
                    )}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-center text-muted-foreground py-8">
                  Không có dữ liệu trả hàng trong kỳ
                </p>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
