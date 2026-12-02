import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Package, X, XCircle } from 'lucide-react';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  cancelOrder,
  confirmBankTransfer,
  getUserOrders,
} from '../services/orderService';
import type { Order, OrderStatus } from '../types';
import {
  formatDateTime,
  formatVND,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
  resolveMediaUrl,
} from '../utils/format';

const STATUS_TABS: Array<{ value: 'ALL' | OrderStatus; label: string }> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PENDING', label: 'Chờ xác nhận' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'SHIPPING', label: 'Đang giao' },
  { value: 'COMPLETED', label: 'Hoàn thành' },
  { value: 'CANCELLED', label: 'Đã hủy' },
];

export function OrdersPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [localTick, setLocalTick] = useState(0);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError('');

    getUserOrders(statusFilter, 1, 50)
      .then((res) => {
        if (active) setOrders(res.items);
      })
      .catch((err) => {
        if (active) {
          setOrders([]);
          setError((err as Error).message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, statusFilter, localTick]);

  const selectedOrder: Order | null = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId],
  );

  const handleConfirmTransfer = async (orderId: string) => {
    if (!user) return;
    setActionBusy(true);
    try {
      await confirmBankTransfer(orderId);
      setLocalTick((t) => t + 1);
      showToast('Đã ghi nhận xác nhận chuyển khoản của bạn!', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!user || !cancelTargetId) return;
    setActionBusy(true);
    try {
      await cancelOrder(cancelTargetId, cancelReason);
      setCancelTargetId(null);
      setCancelReason('');
      setLocalTick((t) => t + 1);
      showToast('Đã hủy đơn hàng và hoàn tồn kho sản phẩm.', 'info');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const bankInfo = selectedOrder?.bankTransferInfo ?? null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-bold">Lịch sử đơn hàng</h1>
        <p className="mt-1 text-sm text-[#5C4750]">
          Theo dõi tiến trình xử lý, xác nhận chuyển khoản hoặc hủy đơn Chờ xác
          nhận
        </p>
      </div>

      {/* Status Filter Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setStatusFilter(tab.value)}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              statusFilter === tab.value
                ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#2D1E24]'
                : 'border-[#F0CFA0] bg-[#FFFDF8] text-[#5C4750] hover:bg-[#FFDDDD]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#2D1E24]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="kasa-card p-10 text-center text-sm text-[#5C4750]">
          Đang tải lịch sử đơn hàng...
        </div>
      ) : orders.length === 0 ? (
        <div className="kasa-card p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-[#B84A69]" />
          <p className="mt-3 text-base font-medium">
            Chưa có đơn hàng nào ở trạng thái này.
          </p>
          <Link
            to="/products"
            className="kasa-btn-primary mt-4 inline-block rounded-full px-5 py-2 text-sm"
          >
            Mua sắm ngay
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const ordMeta = ORDER_STATUS_META[order.status];
            const payMeta = PAYMENT_STATUS_META[order.payment.status];

            return (
              <div key={order.id} className="kasa-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3D4DA] pb-3">
                  <div>
                    <p className="text-base font-bold text-[#2D1E24]">
                      Đơn hàng #{order.orderCode}
                    </p>
                    <p className="text-xs text-[#5C4750]">
                      Đặt lúc: {formatDateTime(order.createdAt)} •{' '}
                      {PAYMENT_METHOD_LABEL[order.payment.method]}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${ordMeta.badgeClass}`}
                    >
                      {ordMeta.label}
                    </span>
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${payMeta.badgeClass}`}
                    >
                      {payMeta.label}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="space-y-1 text-sm text-[#5C4750]">
                    {order.items.map((item) => (
                      <p key={item.id}>
                        <strong className="text-[#2D1E24]">
                          {item.quantity}×
                        </strong>{' '}
                        {item.productNameSnapshot} (
                        {formatVND(item.unitPriceSnapshot)})
                      </p>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right">
                      <p className="text-xs text-[#5C4750]">Tổng thanh toán</p>
                      <p className="text-lg font-bold text-[#B84A69]">
                        {formatVND(order.totalAmount)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedOrderId(order.id)}
                      className="kasa-btn-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Chi tiết
                    </button>

                    {order.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => {
                          setCancelTargetId(order.id);
                          setCancelReason('');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Hủy đơn
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div className="kasa-card max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6">
            <div className="flex items-start justify-between border-b border-[#F3D4DA] pb-3">
              <div>
                <h2 className="font-serif text-2xl font-bold">
                  Chi tiết đơn #{selectedOrder.orderCode}
                </h2>
                <p className="text-xs text-[#5C4750]">
                  Ngày đặt: {formatDateTime(selectedOrder.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                aria-label="Đóng"
                className="rounded-full p-1.5 hover:bg-[#FFDDDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-[#FFF4DE] p-4 text-sm">
                <p className="font-bold">Thông tin nhận hàng</p>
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
                <p className="font-bold">Thanh toán & Trạng thái</p>
                <p className="mt-1">
                  Trạng thái:{' '}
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
                      className="h-12 w-12 rounded-lg border border-[#F0CFA0] bg-[#FFF4DE] object-cover"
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

            <div className="mt-4 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5C4750]">Tạm tính</span>
                <span>{formatVND(selectedOrder.subtotalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C4750]">Phí vận chuyển</span>
                <span>
                  {selectedOrder.shippingFee === 0
                    ? '0 ₫ (Miễn phí)'
                    : formatVND(selectedOrder.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between pt-2 text-base font-bold">
                <span>Tổng thanh toán</span>
                <span className="text-[#B84A69]">
                  {formatVND(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>

            {bankInfo &&
              selectedOrder.status === 'PENDING' &&
              selectedOrder.payment.status === 'UNPAID' && (
                <div className="mt-5 flex flex-col items-center gap-4 rounded-2xl border border-[#F0CFA0] bg-[#FFF4DE] p-4 sm:flex-row">
                  <QrCodeSvg
                    value={`${bankInfo.transferContent}|${bankInfo.amount}`}
                    size={140}
                  />
                  <div className="flex-1 text-sm">
                    <p className="font-bold">Chuyển khoản cho đơn hàng này</p>
                    <p className="mt-1">
                      {bankInfo.bankName} • STK:{' '}
                      <strong>{bankInfo.accountNumber}</strong>
                    </p>
                    <p>
                      Nội dung:{' '}
                      <code className="rounded bg-[#FFCED8] px-1.5 py-0.5 font-bold">
                        {bankInfo.transferContent}
                      </code>
                    </p>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() =>
                        void handleConfirmTransfer(selectedOrder.id)
                      }
                      className="kasa-btn-primary mt-3 rounded-full px-5 py-2 text-xs"
                    >
                      {actionBusy ? 'Đang gửi...' : 'Tôi đã chuyển khoản'}
                    </button>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* Cancel Order Modal */}
      {cancelTargetId && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div className="kasa-card w-full max-w-md p-6">
            <h2 className="font-serif text-xl font-bold">
              Xác nhận hủy đơn hàng?
            </h2>
            <p className="mt-1.5 text-sm text-[#5C4750]">
              Số lượng sản phẩm trong đơn sẽ được tự động hoàn lại vào tồn kho.
            </p>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Lý do hủy đơn (tùy chọn)..."
              className="mt-4 w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelTargetId(null)}
                className="kasa-btn-secondary rounded-full px-4 py-2 text-sm"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleConfirmCancel()}
                className="rounded-full bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {actionBusy ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
