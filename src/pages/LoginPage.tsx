import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogIn, Umbrella } from 'lucide-react';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export function LoginPage() {
  const { login } = useAuth();
  const { mergeGuestCartAfterAuth } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const redirectPath = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      await mergeGuestCartAfterAuth();
      showToast(`Chào mừng ${loggedUser.fullName} quay trở lại!`, 'success');
      if (redirectPath) {
        navigate(redirectPath);
      } else if (loggedUser.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/');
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
            <Umbrella className="h-6 w-6 text-[#2D1E24]" />
          </div>
          <h1 className="font-serif text-2xl font-bold">Đăng nhập Kasa Shop</h1>
          <p className="mt-1 text-sm text-[#5C4750]">
            Đăng nhập để đặt hàng, thanh toán và theo dõi lịch sử đơn hàng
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
            <PasswordInput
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
