'use client';

import { useState } from 'react';
import { Bell, Phone, Copy, ArrowUpDown } from 'lucide-react';
import { useGenerateReminders, useMarkReminded } from '@/hooks/use-reminders';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';

type SortKey = 'currentDebt' | 'daysSincePayment';

export default function RemindersPage() {
  const [days, setDays] = useState(30);
  const [sortBy, setSortBy] = useState<SortKey>('currentDebt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const { data: reminders = [], isLoading } = useGenerateReminders(days);
  const markReminded = useMarkReminded();

  const sorted = [...reminders].sort((a, b) => {
    const valA = a[sortBy];
    const valB = b[sortBy];
    return sortDir === 'desc' ? valB - valA : valA - valB;
  });

  function toggleSort(key: SortKey) {
    if (sortBy === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(key);
      setSortDir('desc');
    }
  }

  async function handleRemind(r: (typeof reminders)[0]) {
    try {
      await navigator.clipboard.writeText(r.message);
      toast.success('Đã copy tin nhắn');
    } catch {
      toast.error('Không thể copy tin nhắn');
    }

    if (r.phone) {
      window.location.href = `tel:${r.phone}`;
    }

    markReminded.mutate(r.customerId);
  }

  function debtBadge(days: number) {
    if (days < 0) return <Badge variant="destructive">Chưa thanh toán</Badge>;
    if (days >= 60) return <Badge variant="destructive">{days} ngày</Badge>;
    if (days >= 30) return <Badge className="bg-amber-500 text-white">{days} ngày</Badge>;
    return <Badge variant="secondary">{days} ngày</Badge>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-500" />
            Nhắc nợ khách hàng
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {sorted.length} khách hàng cần nhắc nợ
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Quá hạn:</span>
          <Select value={String(days)} onValueChange={(v) => setDays(Number(v))}>
            <SelectTrigger className="w-[120px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 ngày</SelectItem>
              <SelectItem value="14">14 ngày</SelectItem>
              <SelectItem value="30">30 ngày</SelectItem>
              <SelectItem value="60">60 ngày</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Danh sách khách nợ quá hạn</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : sorted.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground">
              <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>Không có khách hàng nào cần nhắc nợ</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Khách hàng</TableHead>
                    <TableHead>Số điện thoại</TableHead>
                    <TableHead
                      className="text-right cursor-pointer select-none"
                      onClick={() => toggleSort('currentDebt')}
                    >
                      <span className="flex items-center justify-end gap-1">
                        Số nợ
                        <ArrowUpDown className="w-3 h-3" />
                      </span>
                    </TableHead>
                    <TableHead
                      className="text-center cursor-pointer select-none"
                      onClick={() => toggleSort('daysSincePayment')}
                    >
                      <span className="flex items-center justify-center gap-1">
                        Ngày quá hạn
                        <ArrowUpDown className="w-3 h-3" />
                      </span>
                    </TableHead>
                    <TableHead>Lần thanh toán cuối</TableHead>
                    <TableHead className="text-right">Thao tác</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map((r) => (
                    <TableRow key={r.customerId}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{r.name}</p>
                          <p className="text-xs text-muted-foreground">{r.customerCode}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {r.phone ? (
                          <a
                            href={`tel:${r.phone}`}
                            className="flex items-center gap-1 text-blue-600 hover:underline text-sm"
                          >
                            <Phone className="w-3 h-3" />
                            {r.phone}
                          </a>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-red-600">
                        {formatCurrency(r.currentDebt)}
                      </TableCell>
                      <TableCell className="text-center">
                        {debtBadge(r.daysSincePayment)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {r.lastPaymentDate
                          ? new Date(r.lastPaymentDate).toLocaleDateString('vi-VN')
                          : 'Chưa có'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          onClick={() => handleRemind(r)}
                          disabled={markReminded.isPending}
                        >
                          <Copy className="w-3 h-3" />
                          Nhắc nợ
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
