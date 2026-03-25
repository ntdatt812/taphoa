'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Search, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePayments } from '@/hooks/use-payments';
import { formatCurrency } from '@/lib/utils';

export default function PaymentsPage() {
  const [page, setPage] = useState(1);
  const [partyType, setPartyType] = useState<string>('');
  const [paymentType, setPaymentType] = useState<string>('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const { data, isLoading } = usePayments({
    page,
    limit: 20,
    partyType: (partyType || undefined) as any,
    paymentType: (paymentType || undefined) as any,
    fromDate: dateFrom || undefined,
    toDate: dateTo || undefined,
  });

  const items = data?.data?.data ?? [];
  const meta = data?.data?.meta;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Thu / Chi</h1>
        <Link href="/payments/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            Tạo phiếu
          </Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <Select value={partyType} onValueChange={(v) => { setPartyType(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Đối tượng" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
                <SelectItem value="SUPPLIER">Nhà cung cấp</SelectItem>
              </SelectContent>
            </Select>
            <Select value={paymentType} onValueChange={(v) => { setPaymentType(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Loại phiếu" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="PAYMENT_IN">Phiếu thu</SelectItem>
                <SelectItem value="PAYMENT_OUT">Phiếu chi</SelectItem>
              </SelectContent>
            </Select>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className="w-[160px]"
              placeholder="Từ ngày"
            />
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              className="w-[160px]"
              placeholder="Đến ngày"
            />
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
                    <th className="pb-3 pr-4 font-medium">Mã phiếu</th>
                    <th className="pb-3 pr-4 font-medium">Loại</th>
                    <th className="pb-3 pr-4 font-medium">Đối tượng</th>
                    <th className="pb-3 pr-4 font-medium text-right">Số tiền</th>
                    <th className="pb-3 pr-4 font-medium">Phương thức</th>
                    <th className="pb-3 pr-4 font-medium">Ngày</th>
                    <th className="pb-3 font-medium">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-muted-foreground">
                        Chưa có phiếu thu/chi nào
                      </td>
                    </tr>
                  ) : items.map((p: any) => (
                    <tr key={p.id} className="hover:bg-muted">
                      <td className="py-3 pr-4 font-mono text-xs">{p.code}</td>
                      <td className="py-3 pr-4">
                        {p.paymentType === 'PAYMENT_IN' ? (
                          <Badge className="bg-green-100 text-green-700 hover:bg-green-100 gap-1">
                            <ArrowDownCircle className="h-3 w-3" />
                            Thu
                          </Badge>
                        ) : (
                          <Badge className="bg-red-100 text-red-700 hover:bg-red-100 gap-1">
                            <ArrowUpCircle className="h-3 w-3" />
                            Chi
                          </Badge>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium">{p.party?.name ?? '—'}</div>
                        <div className="text-xs text-muted-foreground">
                          {p.partyType === 'CUSTOMER' ? 'Khách hàng' : 'NCC'}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-right font-semibold tabular-nums">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {p.paymentMethod === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}
                      </td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('vi-VN') : new Date(p.createdAt).toLocaleDateString('vi-VN')}
                      </td>
                      <td className="py-3 text-muted-foreground text-xs max-w-[200px] truncate">
                        {p.note || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Tổng {meta.total} phiếu</p>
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
