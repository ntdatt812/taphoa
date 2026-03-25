'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSupplier, useSupplierDebts } from '@/hooks/use-suppliers';
import { usePurchaseOrders } from '@/hooks/use-purchase-orders';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

const DEBT_TYPE_MAP: Record<string, { label: string; color: string }> = {
  PURCHASE_DEBT: { label: 'Nợ nhập hàng', color: 'bg-red-100 text-red-700' },
  PAYMENT_OUT: { label: 'Đã thanh toán', color: 'bg-green-100 text-green-700' },
  ADJUSTMENT: { label: 'Điều chỉnh', color: 'bg-muted text-foreground' },
};

const STATUS_MAP: Record<string, { label: string; className: string }> = {
  DRAFT: { label: 'Nháp', className: 'bg-muted text-foreground' },
  CONFIRMED: { label: 'Đã xác nhận', className: 'bg-blue-100 text-blue-700' },
  RECEIVED: { label: 'Đã nhận hàng', className: 'bg-green-100 text-green-700' },
  CANCELLED: { label: 'Đã huỷ', className: 'bg-red-100 text-red-700' },
};

export default function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useSupplier(id);
  const { data: debtsData, isLoading: debtsLoading } = useSupplierDebts(id, { limit: 50 });
  const { data: ordersData, isLoading: ordersLoading } = usePurchaseOrders({ supplierId: id, limit: 20 });

  const supplier = data?.data;
  const debts = debtsData?.data?.data ?? [];
  const orders = ordersData?.data?.data ?? [];

  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!supplier) return <div className="text-center py-16 text-muted-foreground">Không tìm thấy nhà cung cấp</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/suppliers">
            <Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button>
          </Link>
          <h1 className="text-2xl font-bold text-foreground">{supplier.name}</h1>
        </div>
        <Link href={`/payments/new?partyType=SUPPLIER&partyId=${supplier.id}`}>
          <Button variant="outline" className="text-blue-600 border-blue-300 hover:bg-blue-50">
            Trả tiền
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="text-base">Thông tin nhà cung cấp</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-muted-foreground">Mã NCC</p>
              <p className="font-mono font-medium">{supplier.code}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Số điện thoại</p>
              <p className="font-medium">{supplier.phone ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Email</p>
              <p>{supplier.email ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Người liên hệ</p>
              <p>{supplier.contactPerson ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Mã số thuế</p>
              <p>{supplier.taxCode ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Địa chỉ</p>
              <p>{supplier.address ?? '—'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Ngày tạo</p>
              <p>{formatDate(supplier.createdAt)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Trạng thái</p>
              <Badge className={supplier.isActive ? 'bg-green-100 text-green-700 hover:bg-green-100' : 'bg-muted text-foreground hover:bg-muted'}>
                {supplier.isActive ? 'Hoạt động' : 'Vô hiệu'}
              </Badge>
            </div>
            {supplier.note && (
              <div className="col-span-2">
                <p className="text-muted-foreground">Ghi chú</p>
                <p>{supplier.note}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Công nợ</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <p className="text-muted-foreground">Nợ hiện tại</p>
              <p className={`text-2xl font-bold ${supplier.currentDebt > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {formatCurrency(supplier.currentDebt)}
              </p>
            </div>
            <p className="text-xs text-muted-foreground">Số tiền còn nợ nhà cung cấp này</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">Đơn nhập hàng</TabsTrigger>
          <TabsTrigger value="debts">Công nợ</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {ordersLoading ? (
                <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-3 pr-4 font-medium">Mã PO</th>
                      <th className="pb-3 pr-4 font-medium">Ngày</th>
                      <th className="pb-3 pr-4 font-medium text-right">Tổng tiền</th>
                      <th className="pb-3 pr-4 font-medium text-right">Đã trả</th>
                      <th className="pb-3 font-medium">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {orders.length === 0 ? (
                      <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Chưa có đơn nhập hàng</td></tr>
                    ) : orders.map((po: any) => {
                      const si = STATUS_MAP[po.status] ?? { label: po.status, className: 'bg-muted text-foreground' };
                      return (
                        <tr key={po.id} className="hover:bg-muted">
                          <td className="py-3 pr-4">
                            <Link href={`/purchase-orders/${po.id}`} className="font-mono text-xs text-blue-600 hover:underline">{po.code}</Link>
                          </td>
                          <td className="py-3 pr-4 text-muted-foreground text-xs">{formatDate(po.orderDate)}</td>
                          <td className="py-3 pr-4 text-right font-medium">{formatCurrency(po.totalAmount)}</td>
                          <td className="py-3 pr-4 text-right text-green-600">{formatCurrency(po.paidAmount)}</td>
                          <td className="py-3">
                            <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${si.className}`}>{si.label}</span>
                          </td>
                        </tr>
                      );
                    })}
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
