'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useQuery } from '@tanstack/react-query';
import { formatCurrency } from '@/lib/utils';
import { Receipt, ArrowUpRight, ArrowDownRight, Calculator } from 'lucide-react';
import api from '@/lib/api';

function useVATReport(params?: { dateFrom?: string; dateTo?: string }) {
  return useQuery({
    queryKey: ['tax', 'report', params],
    queryFn: () => api.get('/tax/report', { params }).then((r) => r.data),
  });
}

export default function TaxReportPage() {
  const [dateFrom, setDateFrom] = React.useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
  );
  const [dateTo, setDateTo] = React.useState(new Date().toISOString().slice(0, 10));

  const { data, isLoading } = useVATReport({ dateFrom, dateTo });
  const report = data?.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Báo cáo thuế GTGT</h1>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Doanh thu bán hàng</CardTitle>
                <Receipt className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatCurrency(report.outputVAT?.totalWithVAT ?? 0)}
                </div>
                <p className="text-xs text-muted-foreground">Bao gồm VAT</p>
              </CardContent>
            </Card>
            <Card className="border-red-200 dark:border-red-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Thuế GTGT đầu ra</CardTitle>
                <ArrowUpRight className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {formatCurrency(report.outputVAT?.vatAmount ?? 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  8% trên {formatCurrency(report.outputVAT?.amountBeforeVAT ?? 0)}
                </p>
              </CardContent>
            </Card>
            <Card className="border-green-200 dark:border-green-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Thuế GTGT đầu vào</CardTitle>
                <ArrowDownRight className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  {formatCurrency(report.inputVAT?.vatAmount ?? 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  8% trên {formatCurrency(report.inputVAT?.amountBeforeVAT ?? 0)}
                </p>
              </CardContent>
            </Card>
            <Card className="border-blue-200 dark:border-blue-800">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Thuế phải nộp</CardTitle>
                <Calculator className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className={`text-2xl font-bold ${(report.vatPayable ?? 0) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(Math.abs(report.vatPayable ?? 0))}
                </div>
                <p className="text-xs text-muted-foreground">
                  {(report.vatPayable ?? 0) > 0 ? 'Phải nộp thêm' : 'Được khấu trừ'}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Công thức tính</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between py-2 border-b">
                <span>Thuế GTGT đầu ra (bán hàng)</span>
                <span className="font-mono text-red-600">{formatCurrency(report.outputVAT?.vatAmount ?? 0)}</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Thuế GTGT đầu vào (mua hàng)</span>
                <span className="font-mono text-green-600">- {formatCurrency(report.inputVAT?.vatAmount ?? 0)}</span>
              </div>
              <div className="flex justify-between py-2 font-bold text-lg">
                <span>= Thuế GTGT phải nộp</span>
                <span className={`font-mono ${(report.vatPayable ?? 0) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {formatCurrency(report.vatPayable ?? 0)}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Lưu ý</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>• Thuế suất GTGT áp dụng: 8% (theo Nghị định 44/2023/NĐ-CP)</p>
              <p>• Số liệu tính trên tổng doanh thu đã bao gồm VAT và tổng giá trị nhập hàng</p>
              <p>• Báo cáo này mang tính tham khảo, vui lòng đối chiếu với kế toán trước khi kê khai</p>
              <p>• Kỳ báo cáo: {dateFrom} → {dateTo}</p>
            </CardContent>
          </Card>
        </>
      ) : null}
    </div>
  );
}
