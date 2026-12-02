import React, { useCallback, useEffect, useState } from 'react';
import {
  Lock,
  Plus,
  Search,
  ShieldAlert,
  Unlock,
  X,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import * as adminService from '../../services/adminService';
import type {
  AdminUser,
  Pagination,
  UserRole,
  UserStatus,
} from '../../types';
import { formatDateTime } from '../../utils/format';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 15,
    totalItems: 0,
    totalPages: 0,
  });
  const [keyword, setKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | UserStatus>('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    email: '',
    password: '',
    fullName: '',
    phone: '',
    role: 'CUSTOMER' as UserRole,
    defaultAddress: '',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.listUsers({
        keyword,
        role: roleFilter,
        status: statusFilter,
        page,
        limit: 15,
      });
      setUsers(data.items);
      setPagination(data.pagination);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [keyword, roleFilter, statusFilter, page, showToast]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.createUser({
        ...form,
        defaultAddress: form.defaultAddress.trim() || null,
      });
      showToast('Tạo tài khoản mới thành công.', 'success');
      setCreateOpen(false);
      setForm({
        email: '',
        password: '',
        fullName: '',
        phone: '',
        role: 'CUSTOMER',
        defaultAddress: '',
      });
      await loadUsers();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (target: AdminUser, nextRole: UserRole) => {
    if (target.role === nextRole) return;
    try {
      await adminService.updateUserRole(target.id, nextRole);
      showToast(
        `Đã đổi vai trò của ${target.email} sang ${nextRole}.`,
        'success',
      );
      await loadUsers();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  const handleToggleLock = async (target: AdminUser) => {
    const nextStatus: UserStatus =
      target.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    const actionLabel = nextStatus === 'LOCKED' ? 'khóa' : 'mở khóa';
    if (
      !window.confirm(
        `Bạn chắc chắn muốn ${actionLabel} tài khoản "${target.email}"?`,
      )
    ) {
      return;
    }

    try {
      await adminService.updateUserStatus(target.id, nextStatus);
      showToast(
        `Đã ${actionLabel} tài khoản ${target.email}.`,
        nextStatus === 'LOCKED' ? 'info' : 'success',
      );
      await loadUsers();
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  };

  return (
    <AdminLayout
      title="Quản lý Người dùng"
      subtitle="Tra cứu tài khoản, cấp quyền ADMIN/CUSTOMER và khóa/mở khóa (bảo vệ Admin cuối cùng)"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F0CFA0] bg-[#FFE8C4]/70 px-3.5 py-1.5 text-xs font-medium text-[#2D1E24]">
          <ShieldAlert className="h-4 w-4 text-[#B84A69]" />
          Không thể tự khóa, tự hạ quyền hoặc vô hiệu hóa Admin hoạt động cuối
          cùng.
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm"
        >
          <Plus className="h-4 w-4" />
          Tạo tài khoản mới
        </button>
      </div>

      {/* Filters */}
      <div className="kasa-card mb-6 grid gap-3 p-4 sm:grid-cols-3">
        <div className="flex items-center rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2">
          <Search className="mr-2 h-4 w-4 text-[#5C4750]" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Email, họ tên, số điện thoại..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value as 'ALL' | UserRole);
            setPage(1);
          }}
          aria-label="Lọc vai trò"
          className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
        >
          <option value="ALL">Tất cả vai trò</option>
          <option value="ADMIN">Quản trị viên (ADMIN)</option>
          <option value="CUSTOMER">Khách hàng (CUSTOMER)</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'ALL' | UserStatus);
            setPage(1);
          }}
          aria-label="Lọc trạng thái tài khoản"
          className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="ACTIVE">Đang hoạt động (ACTIVE)</option>
          <option value="LOCKED">Đã khóa (LOCKED)</option>
        </select>
      </div>

      {loading ? (
        <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
          Đang tải danh sách người dùng...
        </div>
      ) : users.length === 0 ? (
        <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
          Không tìm thấy tài khoản người dùng nào.
        </div>
      ) : (
        <div className="kasa-card overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#F3D4DA] bg-[#FFE8C4]/50 text-xs uppercase text-[#5C4750]">
              <tr>
                <th className="px-4 py-3">Tài khoản</th>
                <th className="px-4 py-3">Liên hệ</th>
                <th className="px-4 py-3">Đơn hàng</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3D4DA]">
              {users.map((u) => {
                const isSelf = currentUser?.id === u.id;
                return (
                  <tr key={u.id} className="hover:bg-[#FFF4DE]/45">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#2D1E24]">
                        {u.fullName}{' '}
                        {isSelf && (
                          <span className="ml-1 rounded-full bg-[#FFCED8] px-2 py-0.5 text-[10px] font-bold">
                            Bạn
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[#5C4750]">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5C4750]">
                      <p>{u.phone}</p>
                      <p>Tạo: {formatDateTime(u.createdAt)}</p>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {u._count?.orders ?? 0} đơn
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          void handleRoleChange(u, e.target.value as UserRole)
                        }
                        aria-label={`Vai trò ${u.email}`}
                        className="rounded-lg border border-[#F0CFA0] bg-[#FFF4DE] px-2.5 py-1 text-xs font-semibold disabled:opacity-60"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="CUSTOMER">CUSTOMER</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          u.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => void handleToggleLock(u)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold disabled:opacity-40 ${
                          u.status === 'ACTIVE'
                            ? 'border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100'
                            : 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                        }`}
                      >
                        {u.status === 'ACTIVE' ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            Khóa
                          </>
                        ) : (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            Mở khóa
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-6 flex justify-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="kasa-btn-secondary rounded-full px-4 py-1.5 text-xs disabled:opacity-50"
          >
            ← Trước
          </button>
          <span className="px-3 py-1.5 text-xs font-medium">
            Trang {pagination.page} / {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="kasa-btn-secondary rounded-full px-4 py-1.5 text-xs disabled:opacity-50"
          >
            Sau →
          </button>
        </div>
      )}

      {/* Create User Modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div className="kasa-card w-full max-w-lg p-6">
            <div className="flex items-center justify-between border-b border-[#F3D4DA] pb-3">
              <h2 className="font-serif text-xl font-bold">
                Tạo tài khoản mới
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-full p-1 hover:bg-[#FFDDDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) =>
                      setForm({ ...form, fullName: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Vai trò *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value as UserRole })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="CUSTOMER">CUSTOMER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Số điện thoại *
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    placeholder="0901234567"
                    className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Mật khẩu (tối thiểu 8 ký tự, chữ & số) *
                </label>
                <input
                  type="password"
                  required
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">
                  Địa chỉ mặc định (tùy chọn)
                </label>
                <input
                  type="text"
                  value={form.defaultAddress}
                  onChange={(e) =>
                    setForm({ ...form, defaultAddress: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="kasa-btn-secondary rounded-full px-4 py-2 text-sm"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="kasa-btn-primary rounded-full px-5 py-2 text-sm"
                >
                  {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
