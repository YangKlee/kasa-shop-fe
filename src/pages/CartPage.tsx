import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatVND, resolveMediaUrl } from '../utils/format';

export function CartPage() {
  const { user } = useAuth();
  const { cart, loading, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  const remainingForFreeShip = Math.max(
    0,
    cart.freeShippingThreshold - cart.subtotal,
  );
  const progressPercent = Math.min(
    100,
    Math.round((cart.subtotal / cart.freeShippingThreshold) * 100),
  );

  const handleProceedCheckout = () => {
    if (!user) {
      navigate('/login?redirect=/checkout');
      return;
    }
    navigate('/checkout');
  };

  if (loading && cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 text-center text-sm text-[#5C4750]">
        Đang tải giỏ hàng...
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-14">
        <div className="kasa-card p-10 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFDDDD]">
            <ShoppingBag className="h-7 w-7 text-[#B84A69]" />
          </div>
          <h1 className="font-serif text-2xl font-bold">
            Giỏ hàng của bạn đang trống
          </h1>
          <p className="mt-2 text-sm text-[#5C4750]">
            Hãy khám phá các mẫu ô che nắng và che mưa tinh tế của Kasa Shop.
          </p>
          <Link
            to="/products"
            className="kasa-btn-primary mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm"
          >
            Khám phá sản phẩm
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">Giỏ hàng của bạn</h1>
          <p className="mt-1 text-sm text-[#5C4750]">
            {cart.totalQuantity} sản phẩm{' '}
            {!user && '(đang lưu tạm trên trình duyệt — sẽ gộp khi đăng nhập)'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void clearCart()}
          className="rounded-full border border-[#F3D4DA] bg-[#FFFDF8] px-4 py-1.5 text-xs font-medium text-[#5C4750] hover:bg-[#FFDDDD]"
        >
          Xóa toàn bộ giỏ
        </button>
      </div>

      {/* Free shipping indicator */}
      <div className="kasa-card mb-6 bg-[#FFE8C4]/70 p-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Truck className="h-4 w-4 text-[#B84A69]" />
          {remainingForFreeShip === 0 ? (
            <span>
              Tuyệt vời! Đơn hàng của bạn đã đủ điều kiện{' '}
              <strong className="text-[#B84A69]">Miễn phí vận chuyển</strong>.
            </span>
          ) : (
            <span>
              Mua thêm{' '}
              <strong className="text-[#B84A69]">
                {formatVND(remainingForFreeShip)}
              </strong>{' '}
              để được <strong>Miễn phí vận chuyển</strong> (từ 500.000 ₫).
            </span>
          )}
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#FFF4DE]">
          <div
            className="h-full rounded-full bg-[#FFCED8] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          {cart.items.map((item) => (
            <div
              key={item.productId}
              className="kasa-card flex flex-col gap-4 p-4 sm:flex-row sm:items-center"
            >
              <img
                src={resolveMediaUrl(item.product.thumbnailUrl)}
                alt={item.product.name}
                onError={(e) => {
                  e.currentTarget.src = '/images/products/fallback.svg';
                }}
                className="h-24 w-24 shrink-0 rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] object-cover"
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#FFE8C4] px-2.5 py-0.5 text-[11px] font-medium">
                    {item.product.category.name}
                  </span>
                  <span className="text-xs text-[#5C4750]">
                    SKU: {item.product.skuCode}
                  </span>
                </div>

                {item.product.slug ? (
                  <Link
                    to={`/products/${item.product.slug}`}
                    className="mt-1 block truncate text-base font-semibold hover:text-[#B84A69]"
                  >
                    {item.product.name}
                  </Link>
                ) : (
                  <p className="mt-1 truncate text-base font-semibold">
                    {item.product.name}
                  </p>
                )}

                <p className="mt-0.5 text-sm font-bold text-[#B84A69]">
                  {formatVND(item.product.price)}
                </p>

                {item.issueMessage && (
                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#FFDDDD] px-2.5 py-1 text-xs font-medium text-[#B84A69]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    {item.issueMessage}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                <div className="flex items-center rounded-full border border-[#F0CFA0] bg-[#FFF4DE] p-0.5">
                  <button
                    type="button"
                    disabled={!item.isAvailable || item.quantity <= 1}
                    onClick={() =>
                      void updateQuantity(item.productId, item.quantity - 1)
                    }
                    aria-label="Giảm số lượng"
                    className="rounded-full p-1.5 hover:bg-[#FFDDDD] disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-bold">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={
                      !item.isAvailable || item.quantity >= item.product.stock
                    }
                    onClick={() =>
                      void updateQuantity(item.productId, item.quantity + 1)
                    }
                    aria-label="Tăng số lượng"
                    className="rounded-full p-1.5 hover:bg-[#FFDDDD] disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold">
                    {formatVND(item.lineTotal)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeItem(item.productId)}
                    title="Xóa sản phẩm"
                    aria-label="Xóa sản phẩm"
                    className="rounded-lg p-1.5 text-[#5C4750] hover:bg-[#FFDDDD] hover:text-[#B84A69]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="lg:col-span-4">
          <div className="kasa-card sticky top-24 p-6">
            <h2 className="font-serif text-xl font-bold">Tóm tắt giỏ hàng</h2>
            <div className="mt-4 space-y-2.5 border-b border-[#F3D4DA] pb-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#5C4750]">Tạm tính</span>
                <span className="font-semibold">{formatVND(cart.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5C4750]">Phí vận chuyển dự kiến</span>
                <span className="font-semibold">
                  {cart.shippingFeePreview === 0
                    ? 'Miễn phí'
                    : formatVND(cart.shippingFeePreview)}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-base font-bold">Tổng dự kiến</span>
              <span className="text-xl font-bold text-[#B84A69]">
                {formatVND(cart.totalPreview)}
              </span>
            </div>

            {cart.hasIssues && (
              <p className="mt-3 rounded-xl bg-[#FFDDDD] p-3 text-xs font-medium text-[#2D1E24]">
                Vui lòng xử lý các sản phẩm hết hàng hoặc vượt tồn kho trước khi
                tiến hành đặt hàng.
              </p>
            )}

            <button
              type="button"
              disabled={cart.hasIssues}
              onClick={handleProceedCheckout}
              className="kasa-btn-primary mt-5 flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm"
            >
              <span>
                {user ? 'Tiến hành đặt hàng' : 'Đăng nhập để đặt hàng'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
