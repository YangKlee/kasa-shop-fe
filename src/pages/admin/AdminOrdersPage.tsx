import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { AdminLayout } from '../../components/AdminLayout';
import { useToast } from '../../context/ToastContext';
import * as adminService from '../../services/adminService';
import type {
  AdminOrder,
  OrderStatus,
  Pagination,
  PaymentMethod,
  PaymentStatus,
} from '../../types';
import {
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
  resolveMediaUrl,
} from '../../utils/format';

export function AdminOrdersPage() {
  const { showToast } = useToast();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 15,
    totalItems: 0,
    totalPages: 0,
  });
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<
    'ALL' | PaymentStatus
  >('ALL');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<
    'ALL' | PaymentMethod
  >('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [busy, setBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminService.listOrders({
        keyword,
        status: statusFilter,
        paymentStatus: paymentStatusFilter,
        paymentMethod: paymentMethodFilter,
        page,
        limit: 15,
      });
      setOrders(data.items);
      setPagination(data.pagination);
      setSelectedOrder((prev) =>
        prev ? data.items.find((o) => o.id === prev.id) ?? prev : null,
      );
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [
    keyword,
    statusFilter,
    paymentStatusFilter,
    paymentMethodFilter,
    page,
    showToast,
  ]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (
    orderId: string,
    nextStatus: Exclude<OrderStatus, 'PENDING'>,
  ) => {
    setBusy(true);
    try {
      const updated = await adminService.updateOrderStatus(
        orderId,
        nextStatus,
        nextStatus === 'CANCELLED' ? cancelReason : undefined,
      );
      setSelectedOrder(updated);
      setCancelReason('');
      showToast(
        `Đã chuyển đơn #${updated.orderCode} sang ${ORDER_STATUS_META[updated.status].label}.`,
        'success',
      );
      await loadOrders();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePaymentChange = async (
    orderId: string,
    nextPaymentStatus: Extract<PaymentStatus, 'PAID' | 'REFUNDED'>,
  ) => {
    setBusy(true);
    try {
      const updated = await adminService.updateOrderPayment(
        orderId,
        nextPaymentStatus,
      );
      setSelectedOrder(updated);
      showToast(
        `Đã cập nhật thanh toán đơn #${updated.orderCode} sang ${PAYMENT_STATUS_META[updated.payment.status].label}.`,
        'success',
      );
      await loadOrders();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Quản lý Đơn hàng"
      subtitle="Tra cứu, cập nhật vòng đời đơn hàng, duyệt thanh toán mock và hủy đơn hoàn tồn kho"
    >
      {/* Filters */}
      <div className="kasa-card mb-6 grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-center rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2">
          <Search className="mr-2 h-4 w-4 text-[#5C4750]" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Mã đơn, người nhận, SĐT, email..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'ALL' | OrderStatus);
            setPage(1);
          }}
          aria-label="Lọc trạng thái đơn"
          className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
        >
          <option value="ALL">Tất cả trạng thái đơn</option>
          <option value="PENDING">Chờ xác nhận</option>
          <option value="CONFIRMED">Đã xác nhận</option>
          <option value="SHIPPING">Đang giao hàng</option>
          <option value="COMPLETED">Hoàn thành</option>
          <option value="CANCELLED">Đã hủy</option>
        </select>

        <select
          value={paymentStatusFilter}
          onChange={(e) => {
            setPaymentStatusFilter(e.target.value as 'ALL' | PaymentStatus);
            setPage(1);
          }}
          aria-label="Lọc trạng thái thanh toán"
          className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
        >
          <option value="ALL">Tất cả thanh toán</option>
          <option value="UNPAID">Chưa thanh toán</option>
          <option value="PENDING_VERIFICATION">Chờ xác nhận thanh toán</option>
          <option value="PAID">Đã thanh toán</option>
          <option value="REFUNDED">Đã hoàn tiền</option>
        </select>

        <select
          value={paymentMethodFilter}
          onChange={(e) => {
            setPaymentMethodFilter(e.target.value as 'ALL' | PaymentMethod);
            setPage(1);
          }}
          aria-label="Lọc phương thức thanh toán"
          className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:outline-none"
        >
          <option value="ALL">Mọi phương thức</option>
          <option value="COD">COD</option>
          <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
        </select>
      </div>

      {loading ? (
        <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
          Đang tải danh sách đơn hàng...
        </div>
      ) : orders.length === 0 ? (
        <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
          Chưa có đơn hàng nào khớp bộ lọc hiện tại.
        </div>
      ) : (
        <div className="kasa-card overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-[#F3D4DA] bg-[#FFE8C4]/50 text-xs uppercase text-[#5C4750]">
              <tr>
                <th className="px-4 py-3">Mã đơn</th>
                <th className="px-4 py-3">Khách hàng</th>
                <th className="px-4 py-3">Tổng tiền</th>
                <th className="px-4 py-3">Trạng thái đơn</th>
                <th className="px-4 py-3">Thanh toán</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3D4DA]">
              {orders.map((ord) => {
                const ordMeta = ORDER_STATUS_META[ord.status];
                const payMeta = PAYMENT_STATUS_META[ord.payment.status];
                return (
                  <tr key={ord.id} className="hover:bg-[#FFF4DE]/45">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-bold">
                        {ord.orderCode}
                      </p>
                      <p className="text-xs text-[#5C4750]">
                        {formatDateTime(ord.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold">{ord.recipientName}</p>
                      <p className="text-xs text-[#5C4750]">
                        {ord.user?.email ?? ord.recipientPhone}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#B84A69]">
                      {formatVND(ord.totalAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ordMeta.badgeClass}`}
                      >
                        {ordMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs font-medium">
                        {ord.payment.method === 'COD' ? 'COD' : 'Chuyển khoản'}
                      </p>
                      <span
                        className={`mt-1 inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${payMeta.badgeClass}`}
                      >
                        {payMeta.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(ord);
                          setCancelReason('');
                        }}
                        className="kasa-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xử lý & Chi tiết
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

      {/* Order Detail & Action Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div className="kasa-card max-h-[92vh] w-full max-w-3xl overflow-y-auto p-6">
            <div className="flex items-start justify-between border-b border-[#F3D4DA] pb-3">
              <div>
                <h2 className="font-serif text-2xl font-bold">
                  Đơn hàng #{selectedOrder.orderCode}
                </h2>
                <p className="text-xs text-[#5C4750]">
                  Tạo lúc: {formatDateTime(selectedOrder.createdAt)} • Khách:{' '}
                  {selectedOrder.user?.fullName} ({selectedOrder.user?.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Đóng"
                className="rounded-full p-1.5 hover:bg-[#FFDDDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#FFF4DE] p-4 text-sm">
                <p className="font-bold">Người nhận & Giao hàng</p>
                <p className="mt-1">
                  {selectedOrder.recipientName} •{' '}
                  {selectedOrder.recipientPhone}
                </p>
                <p className="text-[#5C4750]">
                  {selectedOrder.shippingAddress}
                </p>
                {selectedOrder.note && (
                  <p className="mt-1 text-xs text-[#5C4750]">
                    Ghi chú: {selectedOrder.note}
                  </p>
                )}
              </div>

              <div className="rounded-xl bg-[#FFE8C4]/60 p-4 text-sm">
                <p className="font-bold">Trạng thái & Thanh toán</p>
                <p className="mt-1">
                  Trạng thái đơn:{' '}
                  <strong>
                    {ORDER_STATUS_META[selectedOrder.status].label}
                  </strong>
                </p>
                <p>
                  Phương thức:{' '}
                  <strong>
                    {PAYMENT_METHOD_LABEL[selectedOrder.payment.method]}
                  </strong>
                </p>
                <p>
                  Thanh toán:{' '}
                  <strong>
                    {PAYMENT_STATUS_META[selectedOrder.payment.status].label}
                  </strong>
                </p>
                {selectedOrder.payment.transferReference && (
                  <p className="mt-1 text-xs">
                    Nội dung CK:{' '}
                    <code className="rounded bg-[#FFCED8] px-1.5 py-0.5 font-bold">
                      {selectedOrder.payment.transferReference}
                    </code>
                  </p>
                )}
                {selectedOrder.cancelReason && (
                  <p className="mt-1 text-xs text-rose-900">
                    Lý do hủy: {selectedOrder.cancelReason}
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-y border-[#F3D4DA] py-4">
              {selectedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveMediaUrl(item.thumbnailSnapshot)}
                      alt={item.productNameSnapshot}
                      onError={(e) => {
                        e.currentTarget.src = '/images/products/fallback.svg';
                      }}
                      className="h-12 w-12 rounded-lg border border-[#F0CFA0] object-cover"
                    />
                    <div>
                      <p className="font-semibold">
                        {item.productNameSnapshot}
                      </p>
                      <p className="text-xs text-[#5C4750]">
                        {formatVND(item.unitPriceSnapshot)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold">
                    {formatVND(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                Tạm tính: <strong>{formatVND(selectedOrder.subtotalAmount)}</strong>{' '}
                • Phí ship: <strong>{formatVND(selectedOrder.shippingFee)}</strong>
              </div>
              <div className="text-lg font-bold text-[#B84A69]">
                Tổng: {formatVND(selectedOrder.totalAmount)}
              </div>
            </div>

            {/* Admin Actions */}
            <div className="mt-5 space-y-4 rounded-2xl border border-[#F3D4DA] bg-[#FFF4DE]/75 p-4">
              <div>
                <p className="mb-2 text-xs font-bold uppercase text-[#5C4750]">
                  Xử lý trạng thái thanh toán
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedOrder.status !== 'CANCELLED' &&
                    selectedOrder.payment.method === 'BANK_TRANSFER' &&
                    selectedOrder.payment.status === 'PENDING_VERIFICATION' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handlePaymentChange(selectedOrder.id, 'PAID')
                        }
                        className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Duyệt đã nhận chuyển khoản (PAID)
                      </button>
                    )}

                  {selectedOrder.status !== 'CANCELLED' &&
                    selectedOrder.payment.method === 'COD' &&
                    selectedOrder.payment.status === 'UNPAID' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handlePaymentChange(selectedOrder.id, 'PAID')
                        }
                        className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Xác nhận đã thu COD (PAID)
                      </button>
                    )}

                  {selectedOrder.status === 'CANCELLED' &&
                    selectedOrder.payment.status === 'PAID' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handlePaymentChange(selectedOrder.id, 'REFUNDED')
                        }
                        className="kasa-btn-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                      >
                        Đánh dấu đã hoàn tiền (REFUNDED)
                      </button>
                    )}

                  {selectedOrder.payment.status === 'PAID' &&
                    selectedOrder.status !== 'CANCELLED' && (
                      <span className="text-xs font-medium text-emerald-800">
                        Đơn hàng đã được xác nhận thanh toán đầy đủ.
                      </span>
                    )}

                  {selectedOrder.status !== 'CANCELLED' &&
                    selectedOrder.payment.method === 'BANK_TRANSFER' &&
                    selectedOrder.payment.status === 'UNPAID' && (
                      <span className="text-xs text-[#5C4750]">
                        Chờ khách hàng bấm &quot;Tôi đã chuyển khoản&quot; trước
                        khi duyệt PAID.
                      </span>
                    )}
                </div>
              </div>

              {(selectedOrder.status === 'PENDING' ||
                selectedOrder.status === 'CONFIRMED' ||
                selectedOrder.status === 'SHIPPING') && (
                <div className="border-t border-[#F3D4DA] pt-3">
                  <p className="mb-2 text-xs font-bold uppercase text-[#5C4750]">
                    Chuyển trạng thái đơn hàng
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedOrder.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleStatusChange(selectedOrder.id, 'CONFIRMED')
                        }
                        className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Xác nhận đơn (CONFIRMED)
                      </button>
                    )}

                    {selectedOrder.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleStatusChange(selectedOrder.id, 'SHIPPING')
                        }
                        className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        Chuyển giao hàng (SHIPPING)
                      </button>
                    )}

                    {selectedOrder.status === 'SHIPPING' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleStatusChange(selectedOrder.id, 'COMPLETED')
                        }
                        className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Hoàn thành đơn (COMPLETED)
                      </button>
                    )}

                    {(selectedOrder.status === 'PENDING' ||
                      selectedOrder.status === 'CONFIRMED') && (
                      <div className="flex flex-1 flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={cancelReason}
                          onChange={(e) => setCancelReason(e.target.value)}
                          placeholder="Lý do hủy (tùy chọn)..."
                          className="min-w-48 flex-1 rounded-full border border-[#F0CFA0] bg-[#FFFDF8] px-3 py-1.5 text-xs focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleStatusChange(
                              selectedOrder.id,
                              'CANCELLED',
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Hủy đơn & Hoàn kho
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
