'use client';

import { useState } from 'react';
import { Download, BookOpen, ShoppingCart, BarChart2 } from 'lucide-react';
import { useSalesJournal, usePurchaseJournal, useDebtAging } from '@/hooks/use-accounting';
import { formatCurrency } from '@/lib/utils';
import { downloadExcel } from '@/lib/download';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

type Tab = 'sales' | 'purchases' | 'debt-aging';

function DateRangePicker({
  dateFrom,
  dateTo,
  onChange,
}: {
  dateFrom: string;
  dateTo: string;
  onChange: (from: string, to: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="date"
        value={dateFrom}
        onChange={(e) => onChange(e.target.value, dateTo)}
        className="border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <span className="text-sm text-muted-foreground">—</span>
      <input
        type="date"
        value={dateTo}
        onChange={(e) => onChange(dateFrom, e.target.value)}
        className="border rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </div>
  );
}

function JournalTable({ data, loading }: { data: Array<{ date: string; code: string; description: string; debit_account: string; credit_account: string; amount: number }> | undefined; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}
      </div>
    );
  }
  if (!data || data.length === 0) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Không có dữ liệu</div>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Ngày</TableHead>
          <TableHead>Mã HĐ</TableHead>
          <TableHead>Diễn giải</TableHead>
          <TableHead className="text-center">TK Nợ</TableHead>
          <TableHead className="text-center">TK Có</TableHead>
          <TableHead className="text-right">Số tiền</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row, i) => (
          <TableRow key={i}>
            <TableCell className="text-sm">{row.date}</TableCell>
            <TableCell className="font-mono text-sm">{row.code}</TableCell>
            <TableCell className="text-sm">{row.description}</TableCell>
            <TableCell className="text-center font-mono text-sm font-semibold text-blue-700">{row.debit_account}</TableCell>
            <TableCell className="text-center font-mono text-sm font-semibold text-green-700">{row.credit_account}</TableCell>
            <TableCell className="text-right text-sm">{formatCurrency(row.amount)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function DebtAgingTable({ data, loading }: { data: Array<{ name: string; code: string; type: string; total: number; current: number; days1to30: number; days31to60: number; days61to90: number; daysOver90: number }> | undefined; loading: boolean }) {
  if (loading) {
    return (
      <div className="space-y-2 p-4">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-9 w-full" />)}
      </div>
    );
  }
  if (!data || data.length === 0) {
    return <div className="py-12 text-center text-sm text-muted-foreground">Không có dữ liệu</div>;
  }

  const maxTotal = Math.max(...data.map((d) => d.total), 1);

  return (
    <div className="space-y-3 p-4">
      {data.map((row, i) => (
        <div key={i} className="border rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="font-medium text-sm">{row.name}</span>
              <span className="ml-2 text-xs text-muted-foreground">{row.code}</span>
              <span className={`ml-2 text-xs px-1.5 py-0.5 rounded ${row.type === 'customer' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
                {row.type === 'customer' ? 'Khách hàng' : 'NCC'}
              </span>
            </div>
            <span className="font-bold text-sm">{formatCurrency(row.total)}</span>
          </div>
          <div className="flex gap-1 h-3 rounded overflow-hidden mb-1">
            {row.current > 0 && <div className="bg-green-400" style={{ width: `${(row.current / maxTotal) * 100}%` }} title={`Hiện tại: ${formatCurrency(row.current)}`} />}
            {row.days1to30 > 0 && <div className="bg-yellow-400" style={{ width: `${(row.days1to30 / maxTotal) * 100}%` }} title={`1-30 ngày: ${formatCurrency(row.days1to30)}`} />}
            {row.days31to60 > 0 && <div className="bg-orange-400" style={{ width: `${(row.days31to60 / maxTotal) * 100}%` }} title={`31-60 ngày: ${formatCurrency(row.days31to60)}`} />}
            {row.days61to90 > 0 && <div className="bg-red-400" style={{ width: `${(row.days61to90 / maxTotal) * 100}%` }} title={`61-90 ngày: ${formatCurrency(row.days61to90)}`} />}
            {row.daysOver90 > 0 && <div className="bg-red-700" style={{ width: `${(row.daysOver90 / maxTotal) * 100}%` }} title={`>90 ngày: ${formatCurrency(row.daysOver90)}`} />}
          </div>
          <div className="flex gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-green-400 rounded-sm inline-block" />Hiện tại: {formatCurrency(row.current)}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-yellow-400 rounded-sm inline-block" />1-30 ngày: {formatCurrency(row.days1to30)}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-orange-400 rounded-sm inline-block" />31-60: {formatCurrency(row.days31to60)}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-400 rounded-sm inline-block" />61-90: {formatCurrency(row.days61to90)}</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 bg-red-700 rounded-sm inline-block" />&gt;90: {formatCurrency(row.daysOver90)}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

const today = new Date().toISOString().slice(0, 10);
const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export default function AccountingPage() {
  const [activeTab, setActiveTab] = useState<Tab>('sales');
  const [dateFrom, setDateFrom] = useState(thirtyDaysAgo);
  const [dateTo, setDateTo] = useState(today);

  const params = { dateFrom, dateTo };

  const { data: salesData, isLoading: salesLoading } = useSalesJournal(activeTab === 'sales' ? params : undefined);
  const { data: purchasesData, isLoading: purchasesLoading } = usePurchaseJournal(activeTab === 'purchases' ? params : undefined);
  const { data: debtData, isLoading: debtLoading } = useDebtAging(activeTab === 'debt-aging' ? params : undefined);

  const tabs: { key: Tab; label: string; icon: React.ElementType }[] = [
    { key: 'sales', label: 'Sổ bán hàng', icon: BookOpen },
    { key: 'purchases', label: 'Sổ mua hàng', icon: ShoppingCart },
    { key: 'debt-aging', label: 'Phân tích tuổi nợ', icon: BarChart2 },
  ];

  const exportFilenames: Record<Tab, string> = {
    sales: 'so-ban-hang',
    purchases: 'so-mua-hang',
    'debt-aging': 'phan-tich-tuoi-no',
  };

  function handleExport() {
    const q = new URLSearchParams({ dateFrom, dateTo }).toString();
    downloadExcel(`/accounting/export/${activeTab}?${q}`, exportFilenames[activeTab]);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Kế toán</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Xuất dữ liệu kế toán cho MISA / Fast Accounting</p>
      </div>

      <Card>
        <CardHeader className="pb-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex gap-1 border-b border-border w-full sm:w-auto">
              {tabs.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setActiveTab(key)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
                    activeTab === key
                      ? 'border-blue-600 text-blue-700'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <DateRangePicker
              dateFrom={dateFrom}
              dateTo={dateTo}
              onChange={(f, t) => { setDateFrom(f); setDateTo(t); }}
            />
            <Button variant="outline" size="sm" onClick={handleExport} className="gap-1.5">
              <Download className="w-4 h-4" />
              Xuất Excel
            </Button>
          </div>

          {activeTab === 'sales' && (
            <JournalTable data={salesData} loading={salesLoading} />
          )}
          {activeTab === 'purchases' && (
            <JournalTable data={purchasesData} loading={purchasesLoading} />
          )}
          {activeTab === 'debt-aging' && (
            <DebtAgingTable data={debtData} loading={debtLoading} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
