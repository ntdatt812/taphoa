'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDebtSummary, useCustomerDebts, useSupplierDebts } from '@/hooks/use-debts';
import { formatCurrency } from '@/lib/utils';

export default function DebtsPage() {
  const { data: summaryData, isLoading: summaryLoading } = useDebtSummary();
  const { data: customerDebtsData, isLoading: custLoading } = useCustomerDebts({ limit: 50 });
  const { data: supplierDebtsData, isLoading: suppLoading } = useSupplierDebts({ limit: 50 });

  const summary = summaryData?.data;
  const customerDebts = (customerDebtsData?.data?.data as any[]) ?? [];
  const supplierDebts = (supplierDebtsData?.data?.data as any[]) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Công nợ</h1>

      {summaryLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Tổng nợ khách hàng</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(summary?.totalCustomerDebt ?? 0)}</p>
              <p className="text-xs text-muted-foreground mt-1">Khách hàng còn nợ</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Tổng nợ nhà cung cấp</p>
              <p className="text-2xl font-bold text-orange-600 mt-1">{formatCurrency(summary?.totalSupplierDebt ?? 0)}</p>
              <p className="text-xs text-muted-foreground mt-1">Phải trả NCC</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Công nợ ròng</p>
              <p className={`text-2xl font-bold mt-1 ${(summary?.netDebt ?? 0) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(summary?.netDebt ?? 0)}
              </p>
              <p className="text-xs text-muted-foreground mt-1">KH nợ - NCC nợ</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Tabs defaultValue="customers">
        <TabsList>
          <TabsTrigger value="customers">Công nợ khách hàng</TabsTrigger>
          <TabsTrigger value="suppliers">Công nợ nhà cung cấp</TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {custLoading ? (
                <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">Khách hàng</th>
                      <th className="pb-3 pr-4 font-medium">Loại</th>
                      <th className="pb-3 pr-4 font-medium text-right">Số tiền</th>
                      <th className="pb-3 pr-4 font-medium text-right">Số dư sau</th>
                      <th className="pb-3 font-medium text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {customerDebts.length === 0 ? (
                      <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Không có công nợ khách hàng</td></tr>
                    ) : customerDebts.map((d: any) => (
                      <tr key={d.id} className="hover:bg-muted">
                        <td className="py-3 pr-4">
                          <Link href={`/customers/${d.partyId}`} className="text-blue-600 hover:underline font-medium">
                            {d.partyId}
                          </Link>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                            {d.transactionType}
                          </span>
                        </td>
                        <td className={`py-3 pr-4 text-right font-medium ${d.amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {formatCurrency(d.amount)}
                        </td>
                        <td className="py-3 pr-4 text-right font-medium">{formatCurrency(d.balanceAfter)}</td>
                        <td className="py-3 text-right">
                          <Link href={`/payments/new?partyType=CUSTOMER&partyId=${d.partyId}`}>
                            <Button variant="outline" size="sm" className="h-7 text-green-600 border-green-300">
                              Thu tiền
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="suppliers" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {suppLoading ? (
                <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">Nhà cung cấp</th>
                      <th className="pb-3 pr-4 font-medium">Loại</th>
                      <th className="pb-3 pr-4 font-medium text-right">Số tiền</th>
                      <th className="pb-3 pr-4 font-medium text-right">Số dư sau</th>
                      <th className="pb-3 font-medium text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {supplierDebts.length === 0 ? (
                      <tr><td colSpan={5} className="py-8 text-center text-muted-foreground">Không có công nợ nhà cung cấp</td></tr>
                    ) : supplierDebts.map((d: any) => (
                      <tr key={d.id} className="hover:bg-muted">
                        <td className="py-3 pr-4">
                          <Link href={`/suppliers/${d.partyId}`} className="text-blue-600 hover:underline font-medium">
                            {d.partyId}
                          </Link>
                        </td>
                        <td className="py-3 pr-4">
                          <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700">
                            {d.transactionType}
                          </span>
                        </td>
                        <td className={`py-3 pr-4 text-right font-medium ${d.amount > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {formatCurrency(d.amount)}
                        </td>
                        <td className="py-3 pr-4 text-right font-medium">{formatCurrency(d.balanceAfter)}</td>
                        <td className="py-3 text-right">
                          <Link href={`/payments/new?partyType=SUPPLIER&partyId=${d.partyId}`}>
                            <Button variant="outline" size="sm" className="h-7 text-blue-600 border-blue-300">
                              Trả tiền
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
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
