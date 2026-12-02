import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Boxes,
  CheckCircle2,
  ClipboardList,
  Package,
  RefreshCw,
  Tags,
  Users,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import * as adminService from '../../services/adminService';
import type { AdminDashboardSummary, OrderStatus } from '../../types';
import {
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  resolveMediaUrl,
} from '../../utils/format';

const ORDER_STATUS_BREAKDOWN: Array<{
  status: OrderStatus;
  field: keyof AdminDashboardSummary['orders'];
}> = [
  { status: 'PENDING', field: 'pending' },
  { status: 'CONFIRMED', field: 'confirmed' },
  { status: 'SHIPPING', field: 'shipping' },
  { status: 'COMPLETED', field: 'completed' },
  { status: 'CANCELLED', field: 'cancelled' },
];

const QUICK_SHORTCUTS = [
  {
    to: '/admin/goods?tab=products',
    label: 'Sản phẩm',
    description: 'Quản lý SKU, giá & tồn kho',
    icon: Package,
  },
  {
    to: '/admin/goods?tab=categories',
    label: 'Danh mục',
    description: 'Phân nhóm dòng ô dù',
    icon: Tags,
  },
  {
    to: '/admin/orders',
    label: 'Đơn hàng',
    description: 'Xử lý & duyệt thanh toán',
    icon: ClipboardList,
  },
  {
    to: '/admin/users',
    label: 'Người dùng',
    description: 'Tài khoản & phân quyền',
    icon: Users,
  },
];

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<AdminDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getDashboardSummary();
      setSummary(data);
    } catch (err) {
      setError((err as Error).message || 'Không thể tải dữ liệu tổng quan.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  return (
    <AdminLayout
      title="Tổng quan Quản trị"
      subtitle="Theo dõi doanh thu, đơn hàng, tồn kho và người dùng Kasa Shop"
      actions={
        <button
          type="button"
          onClick={() => void loadSummary()}
          disabled={loading}
          className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      }
    >
      {loading && !summary ? (
        <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
          Đang tải dữ liệu tổng quan...
        </div>
      ) : error && !summary ? (
        <div className="kasa-card space-y-3 border-rose-300 bg-[#FFDDDD]/70 p-6 text-center">
          <p className="text-sm font-medium text-[#2D1E24]">{error}</p>
          <button
            type="button"
            onClick={() => void loadSummary()}
            className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Thử lại
          </button>
        </div>
      ) : summary ? (
        <div className="space-y-6">
          {error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#2D1E24]">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void loadSummary()}
                className="font-semibold text-[#B84A69] hover:underline"
              >
                Thử lại
              </button>
            </div>
          )}

          {/* 4 KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="kasa-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5C4750]">
                    Doanh thu
                  </p>
                  <p className="mt-2 font-serif text-2xl font-bold text-[#B84A69]">
                    {formatVND(summary.revenue)}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFCED8] text-[#2D1E24]">
                  <Banknote className="h-5 w-5 text-[#B84A69]" />
                </span>
              </div>
              <p className="mt-2 text-xs text-[#5C4750]">
                Đơn đã thanh toán / hoàn thành
              </p>
            </div>

            <div className="kasa-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5C4750]">
                    Đơn hàng
                  </p>
                  <p className="mt-2 font-serif text-2xl font-bold text-[#2D1E24]">
                    {summary.orders.total}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE8C4] text-[#2D1E24]">
                  <ClipboardList className="h-5 w-5 text-[#B84A69]" />
                </span>
              </div>
              <p className="mt-2 text-xs text-[#5C4750]">
                <span className="font-semibold text-[#B84A69]">
                  {summary.orders.pending} chờ xác nhận
                </span>{' '}
                • {summary.orders.completed} hoàn thành
              </p>
            </div>

            <div className="kasa-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5C4750]">
                    Sản phẩm & Danh mục
                  </p>
                  <p className="mt-2 font-serif text-2xl font-bold text-[#2D1E24]">
                    {summary.products.total} sản phẩm
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFDDDD] text-[#2D1E24]">
                  <Boxes className="h-5 w-5 text-[#B84A69]" />
                </span>
              </div>
              <p className="mt-2 text-xs text-[#5C4750]">
                {summary.categories.total} danh mục •{' '}
                <span
                  className={
                    summary.products.lowStockCount > 0
                      ? 'font-semibold text-rose-700'
                      : ''
                  }
                >
                  {summary.products.lowStockCount} sắp hết hàng (≤{' '}
                  {summary.products.lowStockThreshold})
                </span>
              </p>
            </div>

            <div className="kasa-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5C4750]">
                    Người dùng
                  </p>
                  <p className="mt-2 font-serif text-2xl font-bold text-[#2D1E24]">
                    {summary.users.total}
                  </p>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFE8C4] text-[#2D1E24]">
                  <Users className="h-5 w-5 text-[#B84A69]" />
                </span>
              </div>
              <p className="mt-2 text-xs text-[#5C4750]">
                {summary.users.active} hoạt động • {summary.users.admins} quản
                trị
              </p>
            </div>
          </div>

          {/* Order Status Breakdown + Quick Shortcuts */}
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="kasa-card p-5 xl:col-span-2">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#F3D4DA] pb-3">
                <h2 className="font-serif text-lg font-bold">
                  Phân bổ trạng thái đơn hàng
                </h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B84A69] hover:underline"
                >
                  Quản lý đơn hàng
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {ORDER_STATUS_BREAKDOWN.map(({ status, field }) => {
                  const meta = ORDER_STATUS_META[status];
                  return (
                    <div
                      key={status}
                      className="rounded-xl border border-[#F3D4DA] bg-[#FFF4DE]/45 p-3"
                    >
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <p className="mt-2 font-serif text-2xl font-bold text-[#2D1E24]">
                        {summary.orders[field]}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="kasa-card p-5">
              <h2 className="mb-4 border-b border-[#F3D4DA] pb-3 font-serif text-lg font-bold">
                Lối tắt nhanh
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
                {QUICK_SHORTCUTS.map((shortcut) => {
                  const Icon = shortcut.icon;
                  return (
                    <Link
                      key={shortcut.to}
                      to={shortcut.to}
                      className="flex items-center justify-between rounded-xl border border-[#F3D4DA] bg-[#FFF4DE]/45 px-3.5 py-2.5 transition-colors hover:border-[#EFA8B8] hover:bg-[#FFDDDD]/55"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFCED8] text-[#B84A69]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-[#2D1E24]">
                            {shortcut.label}
                          </p>
                          <p className="text-xs text-[#5C4750]">
                            {shortcut.description}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#5C4750]" />
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Orders & Low Stock Alerts */}
          <div className="grid gap-6 xl:grid-cols-5">
            <div className="kasa-card overflow-hidden xl:col-span-3">
              <div className="flex items-center justify-between border-b border-[#F3D4DA] px-5 py-4">
                <h2 className="font-serif text-lg font-bold">
                  Đơn hàng gần đây
                </h2>
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B84A69] hover:underline"
                >
                  Xem tất cả
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {summary.recentOrders.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#5C4750]">
                  Chưa có đơn hàng nào trong hệ thống.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-sm">
                    <thead className="border-b border-[#F3D4DA] bg-[#FFE8C4]/45 text-xs uppercase text-[#5C4750]">
                      <tr>
                        <th className="px-4 py-3">Mã đơn</th>
                        <th className="px-4 py-3">Khách hàng</th>
                        <th className="px-4 py-3">Tổng tiền</th>
                        <th className="px-4 py-3">Trạng thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3D4DA]">
                      {summary.recentOrders.map((order) => {
                        const orderMeta = ORDER_STATUS_META[order.status];
                        const payMeta = order.payment
                          ? PAYMENT_STATUS_META[order.payment.status]
                          : null;
                        return (
                          <tr
                            key={order.id}
                            className="hover:bg-[#FFF4DE]/45"
                          >
                            <td className="px-4 py-3">
                              <p className="font-semibold text-[#2D1E24]">
                                {order.orderCode}
                              </p>
                              <p className="text-xs text-[#5C4750]">
                                {formatDateTime(order.createdAt)}
                              </p>
                            </td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-[#2D1E24]">
                                {order.recipientName}
                              </p>
                              <p className="text-xs text-[#5C4750]">
                                {order.user.email}
                              </p>
                            </td>
                            <td className="px-4 py-3 font-semibold text-[#B84A69]">
                              {formatVND(order.totalAmount)}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-col items-start gap-1">
                                <span
                                  className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${orderMeta.badgeClass}`}
                                >
                                  {orderMeta.label}
                                </span>
                                {payMeta && (
                                  <span
                                    className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${payMeta.badgeClass}`}
                                  >
                                    {payMeta.label}
                                  </span>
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
            </div>

            <div className="kasa-card overflow-hidden xl:col-span-2">
              <div className="flex items-center justify-between border-b border-[#F3D4DA] px-5 py-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[#B84A69]" />
                  <h2 className="font-serif text-lg font-bold">
                    Cảnh báo sắp hết hàng (≤{' '}
                    {summary.products.lowStockThreshold})
                  </h2>
                </div>
                <Link
                  to="/admin/goods?tab=products"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#B84A69] hover:underline"
                >
                  Quản lý kho
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {summary.lowStockProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 p-8 text-center text-sm text-emerald-800">
                  <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                  <p className="font-medium">
                    Tất cả sản phẩm đang bán đều có tồn kho ổn định (&gt;{' '}
                    {summary.products.lowStockThreshold}).
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#F3D4DA]">
                  {summary.lowStockProducts.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#FFF4DE]/45"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={resolveMediaUrl(product.thumbnailUrl)}
                          alt={product.name}
                          onError={(e) => {
                            e.currentTarget.src =
                              '/images/products/fallback.svg';
                          }}
                          className="h-11 w-11 shrink-0 rounded-lg border border-[#F0CFA0] bg-[#FFF4DE] object-cover"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#2D1E24]">
                            {product.name}
                          </p>
                          <p className="truncate text-xs text-[#5C4750]">
                            SKU: {product.skuCode} • {product.category.name}
                          </p>
                          <p className="text-xs font-semibold text-[#B84A69]">
                            {formatVND(product.price)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          product.stock === 0
                            ? 'border-rose-300 bg-rose-100 text-rose-900'
                            : 'border-amber-300 bg-amber-100 text-amber-900'
                        }`}
                      >
                        {product.stock === 0
                          ? 'Hết hàng'
                          : `Còn ${product.stock}`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </AdminLayout>
  );
}
