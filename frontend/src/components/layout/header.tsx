'use client';

import { useRouter } from 'next/navigation';
import { Menu, LogOut, User } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '@/stores/auth-store';
import { useLogout } from '@/hooks/use-auth';
import { clearTokens } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const roleLabels: Record<string, string> = {
  OWNER: 'Chủ cửa hàng',
  CASHIER: 'Thu ngân',
  STOCK_KEEPER: 'Thủ kho',
  ACCOUNTANT: 'Kế toán',
};

const roleBadgeVariants: Record<string, 'default' | 'secondary' | 'outline'> = {
  OWNER: 'default',
  CASHIER: 'secondary',
  STOCK_KEEPER: 'secondary',
  ACCOUNTANT: 'secondary',
};

interface HeaderProps {
  onMenuClick: () => void;
  title?: string;
}

export function Header({ onMenuClick, title }: HeaderProps) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useLogout();

  const handleLogout = async () => {
    try {
      await logout.mutateAsync();
    } finally {
      clearTokens();
      router.push('/login');
    }
  };

  return (
    <header className="h-14 border-b border-gray-200 bg-white flex items-center px-4 gap-3 flex-shrink-0">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onMenuClick}
      >
        <Menu className="w-5 h-5" />
      </Button>

      <div className="flex-1 min-w-0">
        {title && (
          <h1 className="text-base font-semibold text-gray-900 truncate">{title}</h1>
        )}
      </div>

      {user && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="flex items-center gap-2 h-9 px-3">
              <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <User className="w-4 h-4 text-blue-600" />
              </div>
              <div className="hidden sm:flex flex-col items-start leading-none">
                <span className="text-sm font-medium text-gray-900">{user.fullName}</span>
                <span className="text-xs text-gray-500">{roleLabels[user.role] ?? user.role}</span>
              </div>
              <Badge
                variant={roleBadgeVariants[user.role] ?? 'outline'}
                className="hidden sm:inline-flex text-[10px] px-1.5 py-0"
              >
                {roleLabels[user.role] ?? user.role}
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="font-medium">{user.fullName}</span>
                <span className="text-xs text-gray-500 font-normal">{user.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-600 focus:text-red-600 cursor-pointer"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Đăng xuất
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </header>
  );
}
