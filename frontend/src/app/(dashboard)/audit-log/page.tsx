'use client';

import { useState } from 'react';
import { Search, ChevronDown, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuditLog } from '@/hooks/use-audit-log';
import { formatDateTime } from '@/lib/utils';

const actionColors: Record<string, string> = {
  CREATE: 'bg-green-100 text-green-700 hover:bg-green-100',
  UPDATE: 'bg-blue-100 text-blue-700 hover:bg-blue-100',
  DELETE: 'bg-red-100 text-red-700 hover:bg-red-100',
  LOGIN: 'bg-purple-100 text-purple-700 hover:bg-purple-100',
  LOGOUT: 'bg-muted text-foreground hover:bg-muted',
};

export default function AuditLogPage() {
  const [search, setSearch] = useState('');
  const [action, setAction] = useState('');
  const [entity, setEntity] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(1);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const { data, isLoading } = useAuditLog({
    search: search || undefined,
    action: action || undefined,
    entity: entity || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    page,
    limit: 20,
  });

  const logs = data?.data?.data ?? data?.data ?? [];
  const meta = data?.data?.meta;

  const toggleRow = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Nhật ký hệ thống</h1>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Tìm theo người dùng, chi tiết..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={action} onValueChange={(v) => { setAction(v === 'all' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Hành động" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả</SelectItem>
                <SelectItem value="CREATE">CREATE</SelectItem>
                <SelectItem value="UPDATE">UPDATE</SelectItem>
                <SelectItem value="DELETE">DELETE</SelectItem>
                <SelectItem value="LOGIN">LOGIN</SelectItem>
                <SelectItem value="LOGOUT">LOGOUT</SelectItem>
              </SelectContent>
            </Select>
            <Input
              placeholder="Đối tượng"
              value={entity}
              onChange={(e) => { setEntity(e.target.value); setPage(1); }}
              className="w-[140px]"
            />
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => { setFromDate(e.target.value); setPage(1); }}
              className="w-[160px]"
            />
            <Input
              type="date"
              value={toDate}
              onChange={(e) => { setToDate(e.target.value); setPage(1); }}
              className="w-[160px]"
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-2 font-medium w-6" />
                    <th className="pb-3 pr-4 font-medium">Thời gian</th>
                    <th className="pb-3 pr-4 font-medium">Người dùng</th>
                    <th className="pb-3 pr-4 font-medium">Hành động</th>
                    <th className="pb-3 pr-4 font-medium">Đối tượng</th>
                    <th className="pb-3 font-medium">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(Array.isArray(logs) ? logs : []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        Không có dữ liệu nhật ký
                      </td>
                    </tr>
                  ) : (
                    (Array.isArray(logs) ? logs : []).map((log: any) => {
                      const isExpanded = expandedRows.has(log.id);
                      const hasDetail = log.detail || log.metadata || log.changes;
                      return (
                        <>
                          <tr key={log.id} className="hover:bg-muted">
                            <td className="py-3 pr-2">
                              {hasDetail && (
                                <button
                                  onClick={() => toggleRow(log.id)}
                                  className="text-muted-foreground hover:text-foreground"
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="w-4 h-4" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4" />
                                  )}
                                </button>
                              )}
                            </td>
                            <td className="py-3 pr-4 text-muted-foreground text-xs whitespace-nowrap">
                              {log.createdAt ? formatDateTime(log.createdAt) : '—'}
                            </td>
                            <td className="py-3 pr-4 font-medium">
                              {log.user?.name ?? log.userName ?? log.userId ?? '—'}
                            </td>
                            <td className="py-3 pr-4">
                              <Badge className={actionColors[log.action] ?? 'bg-muted text-foreground'}>
                                {log.action}
                              </Badge>
                            </td>
                            <td className="py-3 pr-4 text-foreground">
                              {log.entity ?? log.entityType ?? '—'}
                              {log.entityId && (
                                <span className="ml-1 text-xs text-muted-foreground">#{log.entityId}</span>
                              )}
                            </td>
                            <td className="py-3 text-muted-foreground max-w-xs truncate">
                              {typeof log.detail === 'string'
                                ? log.detail
                                : log.description ?? '—'}
                            </td>
                          </tr>
                          {isExpanded && hasDetail && (
                            <tr key={`${log.id}-detail`} className="bg-muted">
                              <td colSpan={6} className="px-4 pb-3 pt-0">
                                <pre className="text-xs bg-muted rounded p-3 overflow-x-auto max-h-48 text-foreground">
                                  {JSON.stringify(
                                    log.detail ?? log.metadata ?? log.changes,
                                    null,
                                    2,
                                  )}
                                </pre>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t">
              <p className="text-sm text-muted-foreground">Tổng {meta.total} bản ghi</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Trước
                </Button>
                <span className="flex items-center text-sm px-2">{page} / {meta.totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
                  Sau
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
