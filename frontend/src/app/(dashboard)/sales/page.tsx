'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSales } from '@/hooks/use-sales';
import { useCustomers } from '@/hooks/use-customers';
import { Sale } from '@/types';
import { formatCurrency, formatDateTime } from '@/lib/utils';

const STATUS_MAP: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  COMPLETED: { label: 'Hoàn thành', variant: 'default' },
  RETURNED: { label: 'Trả hàng', variant: 'secondary' },
  CANCELLED: { label: 'Đã huỷ', variant: 'destructive' },
};

const PAYMENT_MAP: Record<string, string> = {
  CASH: 'Tiền mặt',
  TRANSFER: 'Chuyển khoản',
  MIXED: 'Hỗn hợp',
};

export default function SalesPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useSales({
    search: search || undefined,
    status: status || undefined,
    customerId: customerId || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    page,
    limit: 20,
  });

  const { data: custData } = useCustomers({ limit: 100 });

  const sales = data?.data?.data ?? [];
  const meta = data?.data?.meta;
  const customers = custData?.data?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Hoá đơn bán hàng</h1>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <Input
              placeholder="Tìm mã hoá đơn..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="flex-1 min-w-[160px]"
            />
            <Select value={status} onValueChange={(v) => { setStatus(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="COMPLETED">Hoàn thành</SelectItem>
                <SelectItem value="RETURNED">Trả hàng</SelectItem>
                <SelectItem value="CANCELLED">Đã huỷ</SelectItem>
              </SelectContent>
            </Select>
            <Select value={customerId} onValueChange={(v) => { setCustomerId(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Khách hàng" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả KH</SelectItem>
                {customers.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex gap-2 items-center">
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-[140px]" />
              <span className="text-muted-foreground text-sm">—</span>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-[140px]" />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Mã HD</th>
                    <th className="pb-3 pr-4 font-medium">Khách hàng</th>
                    <th className="pb-3 pr-4 font-medium">Ngày</th>
                    <th className="pb-3 pr-4 font-medium text-right">Tổng tiền</th>
                    <th className="pb-3 pr-4 font-medium text-right">Giá vốn</th>
                    <th className="pb-3 pr-4 font-medium text-right">Lợi nhuận</th>
                    <th className="pb-3 pr-4 font-medium">TT thanh toán</th>
                    <th className="pb-3 pr-4 font-medium">Trạng thái</th>
                    <th className="pb-3 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {sales.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-muted-foreground">Không có hoá đơn nào</td>
                    </tr>
                  ) : sales.map((sale: Sale) => {
                    const statusInfo = STATUS_MAP[sale.status] ?? { label: sale.status, variant: 'secondary' as const };
                    const profitPct = sale.totalAmount > 0 ? ((sale.profit / sale.totalAmount) * 100).toFixed(1) : '0';
                    return (
                      <tr key={sale.id} className="hover:bg-muted">
                        <td className="py-3 pr-4 font-mono text-xs font-medium">{sale.code}</td>
                        <td className="py-3 pr-4">{sale.customer?.name ?? <span className="text-muted-foreground italic">Khách lẻ</span>}</td>
                        <td className="py-3 pr-4 text-muted-foreground text-xs">{formatDateTime(sale.soldAt)}</td>
                        <td className="py-3 pr-4 text-right font-medium">{formatCurrency(sale.totalAmount)}</td>
                        <td className="py-3 pr-4 text-right text-muted-foreground">{formatCurrency(sale.totalCost)}</td>
                        <td className="py-3 pr-4 text-right">
                          <span className={sale.profit >= 0 ? 'text-green-600' : 'text-red-600'}>
                            {formatCurrency(sale.profit)}
                          </span>
                          <span className="text-xs text-muted-foreground ml-1">({profitPct}%)</span>
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground text-xs">{PAYMENT_MAP[sale.paymentMethod] ?? sale.paymentMethod}</td>
                        <td className="py-3 pr-4">
                          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Link href={`/sales/${sale.id}`}>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Tổng {meta.total} hoá đơn</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trước</Button>
                <span className="flex items-center text-sm px-2">{page} / {meta.totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Sau</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
