'use client';

import { useEffect, useState } from 'react';
import { ShoppingCart, PackagePlus, Clock } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

interface ActivityItem {
  type: 'sale' | 'purchase';
  code: string;
  amount: number;
  user?: string;
  time: string;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} giờ trước`;
  return `${Math.floor(hrs / 24)} ngày trước`;
}

export function ActivityFeed() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60000);
    return () => clearInterval(id);
  }, []);

  const { data: salesRes, isLoading: salesLoading } = useQuery({
    queryKey: ['activity-feed', 'sales', tick],
    queryFn: () =>
      api
        .get('/sales', { params: { limit: 10, page: 1, sortBy: 'soldAt', order: 'desc' } })
        .then((r) => r.data),
    staleTime: 55000,
  });

  const { data: posRes, isLoading: posLoading } = useQuery({
    queryKey: ['activity-feed', 'purchase-orders', tick],
    queryFn: () =>
      api
        .get('/purchase-orders', { params: { limit: 10, page: 1 } })
        .then((r) => r.data),
    staleTime: 55000,
  });

  const isLoading = salesLoading || posLoading;

  const activities: ActivityItem[] = [];

  const sales = salesRes?.data?.data ?? salesRes?.data ?? [];
  const pos = posRes?.data?.data ?? posRes?.data ?? [];

  for (const s of Array.isArray(sales) ? sales : []) {
    activities.push({
      type: 'sale',
      code: s.code,
      amount: s.totalAmount,
      user: s.creator?.fullName,
      time: s.soldAt,
    });
  }

  for (const p of Array.isArray(pos) ? pos : []) {
    activities.push({
      type: 'purchase',
      code: p.code,
      amount: p.totalAmount,
      time: p.createdAt,
    });
  }

  activities.sort(
    (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime(),
  );
  const top10 = activities.slice(0, 10);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-500" />
          Hoạt động gần đây
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : top10.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            Chưa có hoạt động nào
          </div>
        ) : (
          <ul className="divide-y">
            {top10.map((item, i) => (
              <li key={i} className="flex items-center gap-3 px-4 py-2.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    item.type === 'sale' ? 'bg-blue-50' : 'bg-purple-50'
                  }`}
                >
                  {item.type === 'sale' ? (
                    <ShoppingCart className="w-4 h-4 text-blue-600" />
                  ) : (
                    <PackagePlus className="w-4 h-4 text-purple-600" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-foreground truncate">
                    {item.type === 'sale' ? (
                      <>
                        {item.user && (
                          <span className="font-medium">{item.user} </span>
                        )}
                        bán <span className="font-mono">{item.code}</span>
                        {' — '}
                        <span className="font-medium text-blue-700">
                          {formatCurrency(item.amount)}
                        </span>
                      </>
                    ) : (
                      <>
                        Nhập hàng <span className="font-mono">{item.code}</span>
                        {' — '}
                        <span className="font-medium text-purple-700">
                          {formatCurrency(item.amount)}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{timeAgo(item.time)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
