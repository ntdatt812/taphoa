'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Monitor,
  Receipt,
  Package,
  FolderTree,
  Warehouse,
  PackagePlus,
  Users,
  Truck,
  FileText,
  Wallet,
  TrendingUp,
  DollarSign,
  BarChart3,
  PieChart,
  UserCog,
  Settings,
  Store,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/auth-store';

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  ownerOnly?: boolean;
}

interface NavGroup {
  title?: string;
  items: NavItem[];
  ownerOnly?: boolean;
}

const navGroups: NavGroup[] = [
  {
    items: [
      { label: 'Tổng quan', href: '/', icon: LayoutDashboard },
    ],
  },
  {
    title: 'Bán hàng',
    items: [
      { label: 'POS', href: '/pos', icon: Monitor },
      { label: 'Hoá đơn', href: '/sales', icon: Receipt },
    ],
  },
  {
    title: 'Hàng hoá',
    items: [
      { label: 'Sản phẩm', href: '/products', icon: Package },
      { label: 'Danh mục', href: '/categories', icon: FolderTree },
      { label: 'Tồn kho', href: '/inventory', icon: Warehouse },
    ],
  },
  {
    title: 'Mua hàng',
    items: [
      { label: 'Đơn nhập hàng', href: '/purchase-orders', icon: PackagePlus },
    ],
  },
  {
    title: 'Đối tác',
    items: [
      { label: 'Khách hàng', href: '/customers', icon: Users },
      { label: 'Nhà cung cấp', href: '/suppliers', icon: Truck },
    ],
  },
  {
    title: 'Tài chính',
    items: [
      { label: 'Công nợ', href: '/debts', icon: FileText },
      { label: 'Thu/Chi', href: '/payments', icon: Wallet },
    ],
  },
  {
    title: 'Báo cáo',
    items: [
      { label: 'Doanh thu', href: '/reports/revenue', icon: TrendingUp },
      { label: 'Lợi nhuận', href: '/reports/profit', icon: DollarSign },
      { label: 'Tồn kho', href: '/reports/inventory-value', icon: BarChart3 },
      { label: 'Công nợ', href: '/reports/debt-summary', icon: PieChart },
    ],
  },
  {
    title: 'Hệ thống',
    ownerOnly: true,
    items: [
      { label: 'Nhân viên', href: '/users', icon: UserCog, ownerOnly: true },
      { label: 'Cài đặt', href: '/settings', icon: Settings, ownerOnly: true },
    ],
  },
];

interface SidebarContentProps {
  onNavigate?: () => void;
}

export function SidebarContent({ onNavigate }: SidebarContentProps) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const isOwner = user?.role === 'OWNER';

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-5 border-b border-sidebar-border">
        <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Store className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">Tạp Hoá Phát Đạt</p>
          <p className="text-xs text-gray-500 truncate">Quản lý bán hàng</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {navGroups.map((group, gi) => {
          if (group.ownerOnly && !isOwner) return null;
          return (
            <div key={gi} className="mb-1">
              {group.title && (
                <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  {group.title}
                </p>
              )}
              {group.items.map((item) => {
                if (item.ownerOnly && !isOwner) return null;
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900',
                    )}
                  >
                    <Icon
                      className={cn('w-4 h-4 flex-shrink-0', active ? 'text-blue-600' : 'text-gray-400')}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>
    </div>
  );
}
