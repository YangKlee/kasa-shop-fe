import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { previewCheckout } from '../services/orderService';
import type { CheckoutPreview } from '../types';
import { formatVND, resolveMediaUrl } from '../utils/format';

export const CHECKOUT_DRAFT_KEY = 'kasa_checkout_draft';

export interface CheckoutDraft {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note: string;
}

export function CheckoutPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [preview, setPreview] = useState<CheckoutPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState<CheckoutDraft>({
    recipientName: '',
    recipientPhone: '',
    shippingAddress: '',
    note: '',
  });
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    setError('');

    previewCheckout()
      .then((data) => {
        if (!active) return;
        setPreview(data);
        setForm((prev) => ({
          recipientName:
            prev.recipientName || data.defaultRecipient.recipientName,
          recipientPhone:
            prev.recipientPhone || data.defaultRecipient.recipientPhone,
          shippingAddress:
            prev.shippingAddress || data.defaultRecipient.shippingAddress,
          note: prev.note,
        }));
      })
      .catch((err) => {
        if (!active) return;
        setPreview(null);
        setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const recipientName = form.recipientName.trim();
    const recipientPhone = form.recipientPhone.trim();
    const shippingAddress = form.shippingAddress.trim();

    if (recipientName.length < 2) {
      setFormError('Tên người nhận phải có ít nhất 2 ký tự.');
      return;
    }
    if (!/^0\d{9,10}$/.test(recipientPhone)) {
      setFormError(
        'Số điện thoại người nhận không hợp lệ (10–11 chữ số, bắt đầu bằng 0).',
      );
      return;
    }
    if (shippingAddress.length < 5) {
      setFormError('Vui lòng nhập địa chỉ giao hàng đầy đủ (tối thiểu 5 ký tự).');
      return;
    }

    const draft: CheckoutDraft = {
      recipientName,
      recipientPhone,
      shippingAddress,
      note: form.note.trim(),
    };

    sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(draft));
    navigate('/payment', { state: draft });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[#5C4750]">
        Đang kiểm tra thông tin đặt hàng...
      </div>
    );
  }

  if (!preview) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="kasa-card p-8 text-center">
          <h1 className="font-serif text-2xl font-bold">
            Không thể tiếp tục đặt hàng
          </h1>
          <p className="mt-2 text-sm text-[#B84A69]">{error}</p>
          <Link
            to="/cart"
            className="kasa-btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại Giỏ hàng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-[#FFCED8] px-3 py-0.5 text-xs font-semibold">
            Bước 1 / 2 • Trang đặt hàng
          </span>
          <h1 className="mt-2 font-serif text-3xl font-bold">
            Thông tin nhận hàng & Rà soát đơn
          </h1>
        </div>
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C4750] hover:text-[#2D1E24]"
        >
          <ArrowLeft className="h-4 w-4" />
          Quay lại giỏ hàng
        </Link>
      </div>

      <form
        onSubmit={handleContinueToPayment}
        className="grid gap-6 lg:grid-cols-12"
      >
        {/* Recipient Info */}
        <div className="kasa-card space-y-4 p-6 lg:col-span-7">
          <div className="flex items-center gap-2 border-b border-[#F3D4DA] pb-3">
            <MapPin className="h-5 w-5 text-[#B84A69]" />
            <h2 className="font-serif text-xl font-bold">
              Địa chỉ giao hàng
            </h2>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#2D1E24]">
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Tên người nhận *
              </label>
              <input
                type="text"
                required
                value={form.recipientName}
                onChange={(e) =>
                  setForm({ ...form, recipientName: e.target.value })
                }
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Số điện thoại *
              </label>
              <input
                type="tel"
                required
                value={form.recipientPhone}
                onChange={(e) =>
                  setForm({ ...form, recipientPhone: e.target.value })
                }
                className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Địa chỉ nhận hàng chi tiết *
            </label>
            <input
              type="text"
              required
              value={form.shippingAddress}
              onChange={(e) =>
                setForm({ ...form, shippingAddress: e.target.value })
              }
              placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Ghi chú đơn hàng (tùy chọn)
            </label>
            <textarea
              rows={3}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Ví dụ: Giao giờ hành chính, gọi điện trước khi giao..."
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>
        </div>

        {/* Order Preview Summary */}
        <div className="lg:col-span-5">
          <div className="kasa-card p-6">
            <h2 className="font-serif text-xl font-bold">
              Sản phẩm đặt mua ({preview.items.length})
            </h2>

            <div className="mt-4 max-h-72 space-y-3 overflow-y-auto border-b border-[#F3D4DA] pb-4">
              {preview.items.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={resolveMediaUrl(item.thumbnailUrl)}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.src = '/images/products/fallback.svg';
                      }}
                      className="h-12 w-12 shrink-0 rounded-lg border border-[#F0CFA0] bg-[#FFF4DE] object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{item.name}</p>
                      <p className="text-xs text-[#5C4750]">
                        {formatVND(item.unitPrice)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 font-semibold">
                    {formatVND(item.lineTotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-4 space-y-2 border-b border-[#F3D4DA] pb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5C4750]">Tạm tính</span>
                <span className="font-semibold">
                  {formatVND(preview.subtotalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C4750]">
                  Phí vận chuyển (miễn phí từ 500.000 ₫)
                </span>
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
              type="submit"
              className="kasa-btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm"
            >
              <span>Tiếp tục đến Thanh toán</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
