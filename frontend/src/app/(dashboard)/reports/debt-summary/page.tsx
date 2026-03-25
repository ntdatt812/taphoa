'use client';

import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Download } from 'lucide-react';
import { useDebtSummaryReport } from '@/hooks/use-reports';
import { formatCurrency } from '@/lib/utils';
import { downloadExcel } from '@/lib/download';

export default function DebtSummaryReportPage() {
  const { data, isLoading } = useDebtSummaryReport();
  const report = data?.data;

  const topDebtors = report?.topDebtors ?? [];
  const netDebt = report?.netDebt ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Báo cáo tổng hợp công nợ</h1>
        <Button
          variant="outline"
          onClick={() => downloadExcel('/reports/export/debts', 'cong-no')}
        >
          <Download className="h-4 w-4 mr-2" />
          Xuất Excel
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Tổng nợ khách hàng</p>
              <p className="text-2xl font-bold text-red-600 mt-2">{formatCurrency(report?.totalCustomerDebt ?? 0)}</p>
              <p className="text-xs text-muted-foreground mt-1">Khách hàng còn nợ chúng ta</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Tổng nợ nhà cung cấp</p>
              <p className="text-2xl font-bold text-orange-600 mt-2">{formatCurrency(report?.totalSupplierDebt ?? 0)}</p>
              <p className="text-xs text-muted-foreground mt-1">Chúng ta còn nợ NCC</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Công nợ ròng</p>
              <p className={`text-2xl font-bold mt-2 ${netDebt >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(netDebt)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {netDebt >= 0 ? 'Chúng ta đang được nợ nhiều hơn' : 'Chúng ta đang nợ nhiều hơn'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Khách hàng nợ nhiều nhất</CardTitle>
              <Link href="/debts">
                <Button variant="ghost" size="sm" className="text-blue-600">Xem tất cả</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : topDebtors.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">Không có công nợ khách hàng</div>
            ) : (
              <div className="space-y-3">
                {topDebtors.slice(0, 10).map((d, i) => (
                  <div key={d.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
                        {i + 1}
                      </span>
                      <Link href={`/customers/${d.id}`} className="font-medium hover:text-blue-600 text-sm">
                        {d.name}
                      </Link>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-600 text-sm">{formatCurrency(d.debt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Nhà cung cấp chúng ta nợ</CardTitle>
              <Link href="/debts?tab=suppliers">
                <Button variant="ghost" size="sm" className="text-blue-600">Xem tất cả</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
            ) : (
              <div className="py-8 text-center text-muted-foreground">
                <p className="text-sm">Xem chi tiết công nợ NCC tại trang</p>
                <Link href="/debts">
                  <Button variant="link" className="mt-2">Quản lý công nợ</Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Tóm tắt</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-3">
              <h4 className="font-medium text-foreground">Công nợ phải thu (KH nợ)</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tổng phải thu</span>
                  <span className="font-medium text-red-600">{formatCurrency(report?.totalCustomerDebt ?? 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Số khách hàng đang nợ</span>
                  <span className="font-medium">{topDebtors.length}</span>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <h4 className="font-medium text-foreground">Công nợ phải trả (NCC)</h4>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tổng phải trả</span>
                  <span className="font-medium text-orange-600">{formatCurrency(report?.totalSupplierDebt ?? 0)}</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
