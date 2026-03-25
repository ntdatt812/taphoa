'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { Plus, Pencil, PowerOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useUsers, useCreateUser, useUpdateUser, useDeactivateUser } from '@/hooks/use-users';
import { User, UserRole } from '@/types';
import { formatDateTime } from '@/lib/utils';

const ROLE_MAP: Record<UserRole, { label: string; color: string }> = {
  OWNER: { label: 'Chủ cửa hàng', color: 'bg-purple-100 text-purple-700' },
  CASHIER: { label: 'Thu ngân', color: 'bg-blue-100 text-blue-700' },
  STOCK_KEEPER: { label: 'Thủ kho', color: 'bg-green-100 text-green-700' },
  ACCOUNTANT: { label: 'Kế toán', color: 'bg-orange-100 text-orange-700' },
};

const createSchema = z.object({
  fullName: z.string().min(1, 'Họ và tên không được để trống'),
  email: z.string().email('Email không hợp lệ'),
  phone: z.string().optional(),
  role: z.enum(['OWNER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT']),
  password: z.string().min(6, 'Mật khẩu ít nhất 6 ký tự'),
});

const updateSchema = z.object({
  fullName: z.string().min(1, 'Họ và tên không được để trống'),
  phone: z.string().optional(),
  role: z.enum(['OWNER', 'CASHIER', 'STOCK_KEEPER', 'ACCOUNTANT']),
  password: z.string().optional(),
});

type CreateFormValues = z.infer<typeof createSchema>;
type UpdateFormValues = z.infer<typeof updateSchema>;

export default function UsersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deactivateId, setDeactivateId] = useState<string | null>(null);
  const [editing, setEditing] = useState<User | null>(null);

  const { data, isLoading } = useUsers({ search: search || undefined, page, limit: 20 });
  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deactivateUser = useDeactivateUser();

  const users = data?.data?.data ?? [];
  const meta = data?.data?.meta;

  const createForm = useForm<CreateFormValues>({ resolver: zodResolver(createSchema) });
  const updateForm = useForm<UpdateFormValues>({ resolver: zodResolver(updateSchema) });

  const openCreate = () => {
    setEditing(null);
    createForm.reset({ fullName: '', email: '', phone: '', role: 'CASHIER', password: '' });
    setDialogOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    updateForm.reset({ fullName: u.fullName, phone: u.phone ?? '', role: u.role, password: '' });
    setDialogOpen(true);
  };

  const onSubmitCreate = async (values: CreateFormValues) => {
    try {
      await createUser.mutateAsync(values);
      toast.success('Tạo người dùng thành công!');
      setDialogOpen(false);
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  const onSubmitUpdate = async (values: UpdateFormValues) => {
    if (!editing) return;
    try {
      const payload = { ...values, password: values.password || undefined };
      await updateUser.mutateAsync({ id: editing.id, data: payload });
      toast.success('Cập nhật người dùng thành công!');
      setDialogOpen(false);
    } catch {
      toast.error('Có lỗi xảy ra');
    }
  };

  const handleDeactivate = async () => {
    if (!deactivateId) return;
    try {
      await deactivateUser.mutateAsync(deactivateId);
      toast.success('Đã vô hiệu hoá người dùng');
    } catch {
      toast.error('Có lỗi xảy ra');
    } finally {
      setDeactivateId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Quản lý người dùng</h1>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4 mr-2" />
          Thêm mới
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <Input
            placeholder="Tìm tên, email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="max-w-sm"
          />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Họ và tên</th>
                    <th className="pb-3 pr-4 font-medium">Email</th>
                    <th className="pb-3 pr-4 font-medium">SĐT</th>
                    <th className="pb-3 pr-4 font-medium">Vai trò</th>
                    <th className="pb-3 pr-4 font-medium">Đăng nhập lần cuối</th>
                    <th className="pb-3 pr-4 font-medium">Trạng thái</th>
                    <th className="pb-3 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {users.length === 0 ? (
                    <tr><td colSpan={7} className="py-8 text-center text-muted-foreground">Không có người dùng nào</td></tr>
                  ) : users.map((u: User) => {
                    const roleInfo = ROLE_MAP[u.role] ?? { label: u.role, color: 'bg-muted text-foreground' };
                    return (
                      <tr key={u.id} className="hover:bg-muted">
                        <td className="py-3 pr-4 font-medium">{u.fullName}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{u.email}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{u.phone ?? '—'}</td>
                        <td className="py-3 pr-4">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${roleInfo.color}`}>
                            {roleInfo.label}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-muted-foreground text-xs">
                          {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : '—'}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge className={u.isActive ? 'bg-green-100 text-green-700 hover:bg-green-100' : 'bg-muted text-foreground hover:bg-muted'}>
                            {u.isActive ? 'Hoạt động' : 'Vô hiệu'}
                          </Badge>
                        </td>
                        <td className="py-3 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(u)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            {u.isActive && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-500 hover:text-red-700"
                                onClick={() => setDeactivateId(u.id)}
                              >
                                <PowerOff className="w-3.5 h-3.5" />
                              </Button>
                            )}
                          </div>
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
              <p className="text-sm text-muted-foreground">Tổng {meta.total} người dùng</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trước</Button>
                <span className="flex items-center text-sm px-2">{page} / {meta.totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage(p => p + 1)}>Sau</Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={dialogOpen && !editing} onOpenChange={(o) => { if (!o) setDialogOpen(false); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm người dùng mới</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(onSubmitCreate)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2 col-span-2">
                <Label>Họ và tên *</Label>
                <Input {...createForm.register('fullName')} placeholder="Nguyễn Văn A" />
                {createForm.formState.errors.fullName && <p className="text-sm text-red-500">{createForm.formState.errors.fullName.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Email *</Label>
                <Input {...createForm.register('email')} type="email" placeholder="email@example.com" />
                {createForm.formState.errors.email && <p className="text-sm text-red-500">{createForm.formState.errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Số điện thoại</Label>
                <Input {...createForm.register('phone')} placeholder="0xxx xxx xxx" />
              </div>
              <div className="space-y-2">
                <Label>Vai trò *</Label>
                <Select defaultValue="CASHIER" onValueChange={(v) => createForm.setValue('role', v as UserRole)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OWNER">Chủ cửa hàng</SelectItem>
                    <SelectItem value="CASHIER">Thu ngân</SelectItem>
                    <SelectItem value="STOCK_KEEPER">Thủ kho</SelectItem>
                    <SelectItem value="ACCOUNTANT">Kế toán</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Mật khẩu *</Label>
                <Input {...createForm.register('password')} type="password" placeholder="Tối thiểu 6 ký tự" />
                {createForm.formState.errors.password && <p className="text-sm text-red-500">{createForm.formState.errors.password.message}</p>}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>Huỷ</Button>
              <Button type="submit" disabled={createUser.isPending}>Tạo người dùng</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={dialogOpen && !!editing} onOpenChange={(o) => { if (!o) { setDialogOpen(false); setEditing(null); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chỉnh sửa người dùng</DialogTitle>
          </DialogHeader>
          <form onSubmit={updateForm.handleSubmit(onSubmitUpdate)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2 col-span-2">
                <Label>Họ và tên *</Label>
                <Input {...updateForm.register('fullName')} />
                {updateForm.formState.errors.fullName && <p className="text-sm text-red-500">{updateForm.formState.errors.fullName.message}</p>}
              </div>
              <div className="space-y-2">
                <Label>Số điện thoại</Label>
                <Input {...updateForm.register('phone')} />
              </div>
              <div className="space-y-2">
                <Label>Vai trò</Label>
                <Select
                  value={editing?.role}
                  onValueChange={(v) => updateForm.setValue('role', v as UserRole)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="OWNER">Chủ cửa hàng</SelectItem>
                    <SelectItem value="CASHIER">Thu ngân</SelectItem>
                    <SelectItem value="STOCK_KEEPER">Thủ kho</SelectItem>
                    <SelectItem value="ACCOUNTANT">Kế toán</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2 col-span-2">
                <Label>Mật khẩu mới (để trống nếu không đổi)</Label>
                <Input {...updateForm.register('password')} type="password" placeholder="Để trống nếu không đổi" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setDialogOpen(false); setEditing(null); }}>Huỷ</Button>
              <Button type="submit" disabled={updateUser.isPending}>Lưu thay đổi</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deactivateId} onOpenChange={() => setDeactivateId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Vô hiệu hoá người dùng?</AlertDialogTitle>
            <AlertDialogDescription>
              Người dùng sẽ không thể đăng nhập vào hệ thống. Bạn có thể kích hoạt lại sau.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Huỷ</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeactivate} className="bg-red-600 hover:bg-red-700">
              Vô hiệu hoá
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
