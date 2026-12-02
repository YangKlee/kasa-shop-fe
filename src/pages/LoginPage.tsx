import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, Umbrella } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { mergeGuestCartAfterLogin } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectPath = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(email.trim(), password);
      if (loggedUser.role === 'customer') {
        await mergeGuestCartAfterLogin();
        showToast(`Chào mừng ${loggedUser.fullName} quay trở lại!`, 'success');
        navigate(redirectPath || '/products');
      } else {
        showToast(`Đã đăng nhập quản trị (${loggedUser.fullName}).`, 'success');
        navigate('/admin/orders');
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="kasa-card p-6 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFCED8]">
            <Umbrella className="h-6 w-6 text-[#3B232B]" />
          </div>
          <h1 className="font-serif text-2xl font-bold">Đăng nhập Kasa Shop</h1>
          <p className="mt-1 text-sm text-[#6E4F58]">
            Đăng nhập để đặt hàng, theo dõi đơn hoặc quản trị cửa hàng
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#3B232B]">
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
            disabled={submitting}
            className="kasa-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            <LogIn className="h-4 w-4" />
            {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>

        <div className="mt-5 rounded-xl bg-[#FFE8C4]/70 p-3.5 text-xs text-[#3B232B]">
          <p className="font-semibold">Tài khoản mẫu:</p>
          <p className="mt-1">
            Khách hàng: <code>customer@kasashop.vn</code> /{' '}
            <code>Customer123!</code>
          </p>
          <p>
            Quản trị: <code>admin@kasashop.vn</code> / <code>Admin123!</code>
          </p>
        </div>

        <p className="mt-5 text-center text-sm text-[#6E4F58]">
          Chưa có tài khoản?{' '}
          <Link
            to="/register"
            className="font-semibold text-[#B84A69] hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
