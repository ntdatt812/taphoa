'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, Package, CalendarClock, CreditCard, ShoppingBag, CheckCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLowStock } from '@/hooks/use-inventory';
import { useExpiringBatches } from '@/hooks/use-batches';
import { useOverdueDebts } from '@/hooks/use-reminders';
import { useSalesToday } from '@/hooks/use-sales';
import { cn } from '@/lib/utils';

const READ_KEY = 'notifications_read_at';

interface Notification {
  id: string;
  type: 'low-stock' | 'expiring' | 'overdue' | 'large-order';
  title: string;
  description: string;
  href: string;
  createdAt: number;
}

function getReadAt(): number {
  if (typeof window === 'undefined') return 0;
  return Number(localStorage.getItem(READ_KEY) ?? '0');
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [readAt, setReadAt] = useState<number>(0);

  useEffect(() => {
    setReadAt(getReadAt());
  }, []);

  const { data: lowStockData } = useLowStock(
    { limit: 100 },
    { refetchInterval: 60000 },
  );
  const { data: expiringData } = useExpiringBatches(30);
  const { data: overdueData } = useOverdueDebts(30);
  const { data: todaySalesData } = useSalesToday(
    { limit: 100 },
    { refetchInterval: 60000 },
  );

  const notifications: Notification[] = [];

  const lowStockItems = Array.isArray(lowStockData)
    ? lowStockData
    : Array.isArray((lowStockData as any)?.data)
      ? (lowStockData as any)?.data
      : ((lowStockData as any)?.data?.data ?? []);
  lowStockItems.slice(0, 5).forEach((item: any) => {
    notifications.push({
      id: `low-stock-${item.productId ?? item.id}`,
      type: 'low-stock',
      title: 'Hàng sắp hết',
      description: `${item.productName ?? item.product?.name ?? 'Sản phẩm'} còn ${item.quantity ?? item.currentStock ?? 0} ${item.unit ?? ''}`.trim(),
      href: '/inventory',
      createdAt: Date.now(),
    });
  });

  const expiringItems = Array.isArray(expiringData)
    ? expiringData
    : Array.isArray((expiringData as any)?.data)
      ? (expiringData as any)?.data
      : ((expiringData as any)?.data?.data ?? []);
  expiringItems.slice(0, 5).forEach((batch: any) => {
    const daysLeft = batch.daysUntilExpiry ?? Math.ceil(
      (new Date(batch.expiryDate).getTime() - Date.now()) / 86400000,
    );
    notifications.push({
      id: `expiring-${batch.id}`,
      type: 'expiring',
      title: 'Sắp hết hạn',
      description: `${batch.productName ?? batch.product?.name ?? 'Sản phẩm'} hết hạn sau ${daysLeft} ngày`,
      href: '/expiry',
      createdAt: Date.now(),
    });
  });

  const overdueItems = Array.isArray(overdueData)
    ? overdueData
    : Array.isArray((overdueData as any)?.data)
      ? (overdueData as any)?.data
      : ((overdueData as any)?.data?.data ?? []);
  overdueItems.slice(0, 5).forEach((debt: any) => {
    notifications.push({
      id: `overdue-${debt.customerId ?? debt.id}`,
      type: 'overdue',
      title: 'Công nợ quá hạn',
      description: `${debt.customerName ?? debt.customer?.name ?? 'Khách hàng'} nợ ${Number(debt.totalDebt ?? debt.amount ?? 0).toLocaleString('vi-VN')}đ`,
      href: '/reminders',
      createdAt: Date.now(),
    });
  });

  const salesItems = Array.isArray(todaySalesData)
    ? todaySalesData
    : Array.isArray((todaySalesData as any)?.data)
      ? (todaySalesData as any)?.data
      : ((todaySalesData as any)?.data?.data ?? []);
  salesItems
    .filter((sale: any) => Number(sale.totalAmount ?? sale.total ?? 0) > 500000)
    .slice(0, 5)
    .forEach((sale: any) => {
      notifications.push({
        id: `large-order-${sale.id}`,
        type: 'large-order',
        title: 'Đơn hàng lớn',
        description: `Đơn #${sale.saleNumber ?? sale.id?.slice(-6) ?? ''} trị giá ${Number(sale.totalAmount ?? sale.total ?? 0).toLocaleString('vi-VN')}đ`,
        href: '/sales',
        createdAt: Date.now(),
      });
    });

  const unreadCount = notifications.filter((n) => n.createdAt > readAt).length;

  const markAllRead = () => {
    const now = Date.now();
    localStorage.setItem(READ_KEY, String(now));
    setReadAt(now);
  };

  const typeConfig = {
    'low-stock': { icon: Package, color: 'text-orange-500', bg: 'bg-orange-50 dark:bg-orange-950' },
    expiring: { icon: CalendarClock, color: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-950' },
    overdue: { icon: CreditCard, color: 'text-red-500', bg: 'bg-red-50 dark:bg-red-950' },
    'large-order': { icon: ShoppingBag, color: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-950' },
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-4 min-w-[1rem] px-1 text-[10px] flex items-center justify-center leading-none"
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" sideOffset={8}>
        <div className="flex items-center justify-between px-4 py-3 border-b">
          <span className="font-semibold text-sm">Thông báo</span>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs text-muted-foreground gap-1 px-2"
              onClick={markAllRead}
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Đánh dấu đã đọc
            </Button>
          )}
        </div>
        {notifications.length === 0 ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            Không có thông báo mới
          </div>
        ) : (
          <ScrollArea className="max-h-[400px]">
            <div className="divide-y">
              {notifications.map((n) => {
                const cfg = typeConfig[n.type];
                const Icon = cfg.icon;
                const isUnread = n.createdAt > readAt;
                return (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors',
                      isUnread && 'bg-muted/30',
                    )}
                  >
                    <div className={cn('mt-0.5 rounded-full p-1.5 flex-shrink-0', cfg.bg)}>
                      <Icon className={cn('w-3.5 h-3.5', cfg.color)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground">{n.title}</p>
                      <p className="text-xs text-muted-foreground leading-snug mt-0.5 line-clamp-2">
                        {n.description}
                      </p>
                    </div>
                    {isUnread && (
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 flex-shrink-0 mt-1.5" />
                    )}
                  </Link>
                );
              })}
            </div>
          </ScrollArea>
        )}
      </PopoverContent>
    </Popover>
  );
}
