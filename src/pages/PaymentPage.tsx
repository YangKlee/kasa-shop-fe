import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Landmark,
  Package,
} from 'lucide-react';
import { QrCodeSvg } from '../components/QrCodeSvg';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import {
  confirmBankTransfer,
  createOrder,
  previewCheckout,
} from '../services/orderService';
import type { CheckoutPreview, Order, PaymentMethod } from '../types';
import { formatVND, PAYMENT_STATUS_META } from '../utils/format';
import { CHECKOUT_DRAFT_KEY, type CheckoutDraft } from './CheckoutPage';

function readDraft(state: unknown): CheckoutDraft | null {
  if (state && typeof state === 'object' && 'recipientName' in state) {
    return state as CheckoutDraft;
  }
  try {
    const raw = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CheckoutDraft;
  } catch {
    return null;
  }
}

export function PaymentPage() {
  const { user } = useAuth();
  const { refreshCart } = useCart();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const draft = useMemo(() => readDraft(location.state), [location.state]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [createdOrder, setCreatedOrder] = useState<Order | null>(null);
  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(true);
  const [previewError, setPreviewError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || createdOrder || !draft) {
      setLoadingPreview(false);
      return;
    }

    let active = true;
    setLoadingPreview(true);
    setPreviewError('');

    previewCheckout()
      .then((data) => {
        if (active) setPreview(data);
      })
      .catch((err) => {
        if (active) setPreviewError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });

    return () => {
      active = false;
    };
  }, [user, createdOrder, draft]);

  if (!createdOrder && !draft) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="kasa-card p-8 text-center">
          <h1 className="font-serif text-2xl font-bold">
            Chưa có thông tin giao hàng
          </h1>
          <p className="mt-2 text-sm text-[#5C4750]">
            Vui lòng hoàn tất thông tin người nhận tại Trang đặt hàng trước khi
            chọn phương thức thanh toán.
          </p>
          <Link
            to="/checkout"
            className="kasa-btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Về Trang đặt hàng
          </Link>
        </div>
      </div>
    );
  }

  if (!createdOrder && loadingPreview) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center text-sm text-[#5C4750]">
        Đang tải thông tin thanh toán...
      </div>
    );
  }

  if (!createdOrder && previewError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="kasa-card p-8 text-center">
          <h1 className="font-serif text-2xl font-bold">
            Không thể tiếp tục thanh toán
          </h1>
          <p className="mt-2 text-sm text-[#B84A69]">{previewError}</p>
          <Link
            to="/cart"
            className="kasa-btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm"
          >
            Quay lại Giỏ hàng
          </Link>
        </div>
      </div>
    );
  }

  const handlePlaceOrder = async () => {
    if (!user || !draft) return;
    setError('');
    setSubmitting(true);
    try {
      const order = await createOrder({
        ...draft,
        paymentMethod,
      });
      sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
      await refreshCart();
      setCreatedOrder(order);
      showToast(`Đặt hàng thành công (${order.orderCode})!`, 'success');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!user || !createdOrder) return;
    setSubmitting(true);
    try {
      const updated = await confirmBankTransfer(createdOrder.id);
      setCreatedOrder(updated);
      showToast(
        'Đã ghi nhận xác nhận chuyển khoản của bạn (Chờ xác nhận thanh toán).',
        'success',
      );
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    const payMeta = PAYMENT_STATUS_META[createdOrder.payment.status];
    const bankInfo = createdOrder.bankTransferInfo;

    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="kasa-card p-6 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-bold">
              Đặt hàng thành công!
            </h1>
            <p className="mt-1.5 text-sm text-[#5C4750]">
              Mã đơn hàng của bạn:{' '}
              <strong className="text-[#2D1E24]">{createdOrder.orderCode}</strong>
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <span className="rounded-full border border-[#F0CFA0] bg-[#FFE8C4] px-3 py-1 text-xs font-semibold">
                Trạng thái đơn: Chờ xác nhận
              </span>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-semibold ${payMeta.badgeClass}`}
              >
                Thanh toán: {payMeta.label}
              </span>
            </div>
          </div>

          {bankInfo && createdOrder.payment.method === 'BANK_TRANSFER' && (
            <div className="mt-8 rounded-2xl border border-[#F0CFA0] bg-[#FFF4DE] p-5">
              <h2 className="text-base font-bold text-[#2D1E24]">
                Thông tin chuyển khoản ngân hàng (Mock)
              </h2>
              <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row">
                <QrCodeSvg
                  value={`${bankInfo.transferContent}|${bankInfo.amount}`}
                />
                <div className="flex-1 space-y-2 text-sm">
                  <p>
                    <span className="text-[#5C4750]">Ngân hàng:</span>{' '}
                    <strong>{bankInfo.bankName}</strong>
                  </p>
                  <p>
                    <span className="text-[#5C4750]">Số tài khoản:</span>{' '}
                    <strong className="font-mono text-base">
                      {bankInfo.accountNumber}
                    </strong>
                  </p>
                  <p>
                    <span className="text-[#5C4750]">Chủ tài khoản:</span>{' '}
                    <strong>{bankInfo.accountHolder}</strong>
                  </p>
                  <p>
                    <span className="text-[#5C4750]">Số tiền:</span>{' '}
                    <strong className="text-[#B84A69]">
                      {formatVND(bankInfo.amount)}
                    </strong>
                  </p>
                  <p>
                    <span className="text-[#5C4750]">Nội dung chuyển khoản:</span>{' '}
                    <code className="rounded bg-[#FFCED8] px-2 py-0.5 font-bold">
                      {bankInfo.transferContent}
                    </code>
                  </p>

                  {createdOrder.payment.status === 'UNPAID' ? (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleConfirmTransfer()}
                      className="kasa-btn-primary mt-3 rounded-full px-5 py-2 text-sm"
                    >
                      {submitting ? 'Đang gửi...' : 'Tôi đã chuyển khoản'}
                    </button>
                  ) : (
                    <p className="mt-3 inline-block rounded-xl bg-[#FFE8C4] px-3 py-1.5 text-xs font-semibold text-[#2D1E24]">
                      Đã ghi nhận bạn báo chuyển khoản thành công!
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/account/orders"
              className="kasa-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm"
            >
              <Package className="h-4 w-4" />
              Xem lịch sử đơn hàng
            </Link>
            <Link
              to="/products"
              className="kasa-btn-secondary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm"
            >
              Tiếp tục mua sắm
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-[#FFCED8] px-3 py-0.5 text-xs font-semibold">
            Bước 2 / 2 • Trang thanh toán
          </span>
          <h1 className="mt-2 font-serif text-3xl font-bold">
            Chọn phương thức thanh toán
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/checkout')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C4750] hover:text-[#2D1E24]"
        >
          <ArrowLeft className="h-4 w-4" />
          Sửa thông tin nhận hàng
        </button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#2D1E24]">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="kasa-card p-6">
            <h2 className="font-serif text-xl font-bold">
              Phương thức thanh toán
            </h2>
            <div className="mt-4 space-y-3">
              <label
                className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                  paymentMethod === 'COD'
                    ? 'border-[#B84A69] bg-[#FFDDDD]/55'
                    : 'border-[#F0CFA0] bg-[#FFF4DE]/60 hover:bg-[#FFE8C4]/50'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'COD'}
                  onChange={() => setPaymentMethod('COD')}
                  className="mt-1 accent-[#B84A69]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <Banknote className="h-4 w-4 text-[#B84A69]" />
                    <span>Thanh toán khi nhận hàng (COD)</span>
                  </div>
                  <p className="mt-1 text-xs text-[#5C4750]">
                    Thanh toán tiền mặt trực tiếp cho nhân viên giao hàng khi
                    nhận kiện ô.
                  </p>
                </div>
              </label>

              <label
                className={`flex cursor-pointer items-start gap-3.5 rounded-2xl border p-4 transition-colors ${
                  paymentMethod === 'BANK_TRANSFER'
                    ? 'border-[#B84A69] bg-[#FFDDDD]/55'
                    : 'border-[#F0CFA0] bg-[#FFF4DE]/60 hover:bg-[#FFE8C4]/50'
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === 'BANK_TRANSFER'}
                  onChange={() => setPaymentMethod('BANK_TRANSFER')}
                  className="mt-1 accent-[#B84A69]"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <Landmark className="h-4 w-4 text-[#B84A69]" />
                    <span>Chuyển khoản ngân hàng (QR Mock)</span>
                  </div>
                  <p className="mt-1 text-xs text-[#5C4750]">
                    Hiển thị thông tin ngân hàng thụ hưởng, nội dung{' '}
                    <code>KASA &lt;Mã đơn&gt;</code> và mã QR ngay sau khi tạo
                    đơn.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {draft && (
            <div className="kasa-card bg-[#FFE8C4]/45 p-5 text-sm">
              <h3 className="font-bold">Thông tin giao hàng đã chọn</h3>
              <p className="mt-1.5">
                {draft.recipientName} • {draft.recipientPhone}
              </p>
              <p className="text-[#5C4750]">{draft.shippingAddress}</p>
              {draft.note && (
                <p className="mt-1 text-xs text-[#5C4750]">
                  Ghi chú: {draft.note}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Payment Summary */}
        {preview && (
          <div className="lg:col-span-5">
            <div className="kasa-card p-6">
              <h2 className="font-serif text-xl font-bold">
                Chi tiết thanh toán
              </h2>
              <div className="mt-4 space-y-2 border-b border-[#F3D4DA] pb-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5C4750]">
                    Tạm tính ({preview.items.length} mặt hàng)
                  </span>
                  <span className="font-semibold">
                    {formatVND(preview.subtotalAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C4750]">Phí vận chuyển</span>
                  <span className="font-semibold">
                    {preview.shippingFee === 0
                      ? '0 ₫ (Miễn phí)'
                      : formatVND(preview.shippingFee)}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-base font-bold">Tổng thanh toán</span>
                <span className="text-2xl font-bold text-[#B84A69]">
                  {formatVND(preview.totalAmount)}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handlePlaceOrder()}
                className="kasa-btn-primary mt-6 w-full rounded-full px-6 py-3 text-sm"
              >
                {submitting
                  ? 'Đang xử lý đơn hàng...'
                  : paymentMethod === 'COD'
                    ? 'Xác nhận đặt hàng (COD)'
                    : 'Đặt hàng & Lấy thông tin chuyển khoản'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
