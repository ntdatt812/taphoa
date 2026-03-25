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
  Bell,
  Clock,
  ScrollText,
  Tag,
  ListOrdered,
  Star,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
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
      { label: 'Hạn sử dụng', href: '/expiry', icon: CalendarClock },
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
      { label: 'Nhắc nợ', href: '/reminders', icon: Bell },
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
    title: 'Vận hành',
    items: [
      { label: 'Ca làm việc', href: '/shifts', icon: Clock },
      { label: 'Nhật ký', href: '/audit-log', icon: ScrollText, ownerOnly: true },
    ],
  },
  {
    title: 'Marketing',
    items: [
      { label: 'Khuyến mãi', href: '/promotions', icon: Tag },
      { label: 'Bảng giá', href: '/price-lists', icon: ListOrdered },
      { label: 'Tích điểm', href: '/loyalty', icon: Star },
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
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function SidebarContent({ onNavigate, collapsed, onToggleCollapse }: SidebarContentProps) {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const isOwner = user?.role === 'OWNER';

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  // ---------- Collapsed state ----------
  if (collapsed) {
    return (
      <div className={cn(
        'flex flex-col h-full transition-all duration-[250ms] ease-in-out',
        'bg-[hsl(var(--sidebar-bg))]',
      )}>
        {/* Logo — icon only */}
        <div className="flex items-center justify-center py-4 border-b border-[hsl(var(--sidebar-border))]">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center">
            <Store className="w-4 h-4 text-white" />
          </div>
        </div>

        {/* Toggle expand */}
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="flex items-center justify-center py-2 text-slate-400 hover:text-slate-600 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {/* Nav icons with tooltips */}
        <TooltipPrimitive.Provider delayDuration={0}>
          <nav className="flex-1 overflow-y-auto py-2 px-1 space-y-0.5">
            {navGroups.map((group, gi) => {
              if (group.ownerOnly && !isOwner) return null;
              return (
                <div key={gi}>
                  {group.items.map((item) => {
                    if (item.ownerOnly && !isOwner) return null;
                    const Icon = item.icon;
                    const active = isActive(item.href);
                    return (
                      <TooltipPrimitive.Root key={item.href}>
                        <TooltipPrimitive.Trigger asChild>
                          <Link
                            href={item.href}
                            onClick={onNavigate}
                            className={cn(
                              'flex items-center justify-center p-2 my-0.5 transition-colors',
                              active
                                ? 'bg-[hsl(var(--sidebar-active-bg))] rounded-[6px] text-[hsl(var(--sidebar-active-text))]'
                                : 'text-slate-500 hover:bg-slate-50 rounded-[6px]',
                            )}
                          >
                            <Icon className="w-4 h-4 flex-shrink-0" />
                          </Link>
                        </TooltipPrimitive.Trigger>
                        <TooltipPrimitive.Portal>
                          <TooltipPrimitive.Content
                            side="right"
                            sideOffset={8}
                            className="bg-slate-900 text-white text-xs px-2 py-1 rounded shadow-lg z-50"
                          >
                            {item.label}
                          </TooltipPrimitive.Content>
                        </TooltipPrimitive.Portal>
                      </TooltipPrimitive.Root>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </TooltipPrimitive.Provider>

        {/* User avatar at bottom */}
        {user && (
          <div className="border-t border-[hsl(var(--sidebar-border))] py-3 flex items-center justify-center">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white text-xs font-semibold">
              {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---------- Expanded state ----------
  return (
    <div className={cn(
      'flex flex-col h-full transition-all duration-[250ms] ease-in-out',
      'bg-[hsl(var(--sidebar-bg))]',
    )}>
      {/* Logo area */}
      <div className="flex items-center gap-3 px-3 py-4 border-b border-[hsl(var(--sidebar-border))]">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg flex items-center justify-center flex-shrink-0">
          <Store className="w-4 h-4 text-white" />
        </div>
        <span className="text-sm font-bold text-slate-800 truncate">POSTapHoa</span>
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="ml-auto text-slate-400 hover:text-slate-600 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-2 px-2">
        {navGroups.map((group, gi) => {
          if (group.ownerOnly && !isOwner) return null;
          return (
            <div key={gi}>
              {group.title && (
                <p className="text-[9px] font-semibold uppercase tracking-wider text-[hsl(var(--sidebar-group-label))] px-2 pt-4 pb-1">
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
                      'flex items-center gap-3 px-2 py-1.5 text-sm transition-colors my-0.5',
                      active
                        ? 'bg-[hsl(var(--sidebar-active-bg))] border border-[hsl(var(--sidebar-active-border))] text-[hsl(var(--sidebar-active-text))] rounded-[7px] font-semibold'
                        : 'text-slate-600 hover:bg-slate-50 rounded-[6px]',
                    )}
                  >
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* User info at bottom */}
      {user && (
        <div className="border-t border-[hsl(var(--sidebar-border))] px-3 py-3 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
            {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-700 truncate">{user.fullName}</p>
            <p className="text-[10px] text-slate-400 truncate">{user.role === 'OWNER' ? 'Chủ cửa hàng' : 'Nhân viên'}</p>
          </div>
        </div>
      )}
    </div>
  );
}
