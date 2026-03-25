'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCustomer, useCustomerDebts } from '@/hooks/use-customers';
import { useSales } from '@/hooks/use-sales';
import { formatCurrency, formatDateTime, formatDate } from '@/lib/utils';

const DEBT_TYPE_MAP: Record<string, { label: string; color: string }> = {
  SALE_DEBT: { label: 'Nợ bán hàng', color: 'bg-red-100 text-red-700' },
  PAYMENT_IN: { label: 'Thanh toán', color: 'bg-green-100 text-green-700' },
  RETURN_CREDIT: { label: 'Trả hàng', color: 'bg-blue-100 text-blue-700' },
  ADJUSTMENT: { label: 'Điều chỉnh', color: 'bg-muted text-foreground' },
};

export default function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useCustomer(id);
  const { data: debtsData, isLoading: debtsLoading } = useCustomerDebts(id, { limit: 50 });
  const { data: salesData, isLoading: salesLoading } = useSales({ customerId: id, limit: 20 });

  const customer = data?.data;
  const debts = debtsData?.data?.data ?? [];
  const sales = salesData?.data?.data ?? [];

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!customer) return <div className="text-center py-16 text-muted-foreground">Không tìm thấy khách hàng</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/customers">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">{customer.name}</h1>
        </div>
        <Link href={`/payments/new?partyType=CUSTOMER&partyId=${customer.id}`}>
          <Button variant="outline" className="text-green-600 border-green-300 hover:bg-green-50">
            Thu tiền
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="text-base">Thông tin khách hàng</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Mã KH</p>
              <p className="font-mono font-medium">{customer.code}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Số điện thoại</p>
              <p className="font-medium">{customer.phone ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Email</p>
              <p>{customer.email ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Địa chỉ</p>
              <p>{customer.address ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Ngày tạo</p>
              <p>{formatDate(customer.createdAt)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Trạng thái</p>
              <Badge className={customer.isActive ? 'bg-green-100 text-green-700 hover:bg-green-100' : 'bg-muted text-foreground hover:bg-muted'}>
                {customer.isActive ? 'Hoạt động' : 'Vô hiệu'}
              </Badge>
            </div>
            {customer.note && (
              <div className="col-span-2">
                <p className="text-muted-foreground">Ghi chú</p>
                <p className="text-foreground">{customer.note}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Công nợ</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-muted-foreground">Nợ hiện tại</p>
              <p className={`text-2xl font-bold ${customer.currentDebt > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(customer.currentDebt)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Hạn mức nợ</p>
              <p className="font-medium">{formatCurrency(customer.debtLimit)}</p>
            </div>
            {customer.debtLimit > 0 && (
              <div className="pt-2">
                <div className="flex justify-between text-xs text-muted-foreground mb-1">
                  <span>Sử dụng</span>
                  <span>{Math.min(100, Math.round((customer.currentDebt / customer.debtLimit) * 100))}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${customer.currentDebt > customer.debtLimit ? 'bg-red-500' : 'bg-blue-500'}`}
                    style={{ width: `${Math.min(100, (customer.currentDebt / customer.debtLimit) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sales">
        <TabsList>
          <TabsTrigger value="sales">Lịch sử mua hàng</TabsTrigger>
          <TabsTrigger value="debts">Công nợ</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {salesLoading ? (
                <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">Mã HD</th>
                      <th className="pb-3 pr-4 font-medium">Ngày</th>
                      <th className="pb-3 pr-4 font-medium text-right">Tổng tiền</th>
                      <th className="pb-3 pr-4 font-medium text-right">Đã trả</th>
                      <th className="pb-3 font-medium">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {sales.length === 0 ? (
                      <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Chưa có lịch sử mua hàng</td></tr>
                    ) : sales.map((s: any) => (
                      <tr key={s.id} className="hover:bg-muted">
                        <td className="py-3 pr-4">
                          <Link href={`/sales/${s.id}`} className="font-mono text-xs text-blue-600 hover:underline">{s.code}</Link>
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground text-xs">{formatDateTime(s.soldAt)}</td>
                        <td className="py-3 pr-4 text-right font-medium">{formatCurrency(s.totalAmount)}</td>
                        <td className="py-3 pr-4 text-right text-green-600">{formatCurrency(s.paidAmount)}</td>
                        <td className="py-3">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${
                            s.status === 'COMPLETED' ? 'bg-green-100 text-green-700' :
                            s.status === 'RETURNED' ? 'bg-muted text-foreground' : 'bg-red-100 text-red-700'
                          }`}>{s.status === 'COMPLETED' ? 'Hoàn thành' : s.status === 'RETURNED' ? 'Trả hàng' : 'Đã huỷ'}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="debts" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {debtsLoading ? (
                <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">Ngày</th>
                      <th className="pb-3 pr-4 font-medium">Loại</th>
                      <th className="pb-3 pr-4 font-medium text-right">Số tiền</th>
                      <th className="pb-3 pr-4 font-medium text-right">Số dư trước</th>
                      <th className="pb-3 font-medium text-right">Số dư sau</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {debts.length === 0 ? (
                      <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Chưa có giao dịch nào</td></tr>
                    ) : debts.map((d: any) => {
                      const typeInfo = DEBT_TYPE_MAP[d.transactionType] ?? { label: d.transactionType, color: 'bg-muted text-foreground' };
                      return (
                        <tr key={d.id} className="hover:bg-muted">
                          <td className="py-3 pr-4 text-muted-foreground text-xs">{formatDateTime(d.createdAt)}</td>
                          <td className="py-3 pr-4">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${typeInfo.color}`}>{typeInfo.label}</span>
                          </td>
                          <td className={`py-3 pr-4 text-right font-medium ${d.amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {d.amount > 0 ? '+' : ''}{formatCurrency(d.amount)}
                          </td>
                          <td className="py-3 pr-4 text-right text-muted-foreground">{formatCurrency(d.balanceBefore)}</td>
                          <td className="py-3 text-right font-medium">{formatCurrency(d.balanceAfter)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
