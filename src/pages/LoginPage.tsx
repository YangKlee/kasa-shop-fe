import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, Sparkles, Umbrella } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { mergeGuestCartForUser } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const redirectPath = searchParams.get('redirect');

  const handleFillDemo = () => {
    setEmail('customer@kasashop.vn');
    setPassword('Customer123!');
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const loggedUser = login(email, password);
      mergeGuestCartForUser(loggedUser.id);
      showToast(`Chào mừng ${loggedUser.fullName} quay trở lại!`, 'success');
      navigate(redirectPath || '/');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="kasa-card p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFCED8]">
            <Umbrella className="h-6 w-6 text-[#2D1E24]" />
          </div>
          <h1 className="font-serif text-2xl font-bold">Đăng nhập Kasa Shop</h1>
          <p className="mt-1 text-sm text-[#5C4750]">
            Đăng nhập để đặt hàng, thanh toán và xem lịch sử đơn hàng
          </p>
        </div>

        {/* Demo Account Box */}
        <div className="mb-5 rounded-2xl border border-[#F0CFA0] bg-[#FFE8C4]/75 p-4 text-xs text-[#2D1E24]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 font-bold">
              <Sparkles className="h-3.5 w-3.5 text-[#B84A69]" />
              Tài khoản Khách hàng Demo
            </span>
            <button
              type="button"
              onClick={handleFillDemo}
              className="rounded-full border border-[#EFA8B8] bg-[#FFCED8] px-3 py-1 font-semibold hover:bg-[#FFBBC9]"
            >
              Điền nhanh tài khoản Demo
            </button>
          </div>
          <p className="mt-2 text-[#5C4750]">
            Email: <code className="font-semibold text-[#2D1E24]">customer@kasashop.vn</code>
          </p>
          <p className="text-[#5C4750]">
            Mật khẩu: <code className="font-semibold text-[#2D1E24]">Customer123!</code>
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#2D1E24]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Mật khẩu</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="kasa-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            <LogIn className="h-4 w-4" />
            Đăng nhập
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#5C4750]">
          Chưa có tài khoản?{' '}
          <Link
            to={
              redirectPath
                ? `/register?redirect=${encodeURIComponent(redirectPath)}`
                : '/register'
            }
            className="font-semibold text-[#B84A69] hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
