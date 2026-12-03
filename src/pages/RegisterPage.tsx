import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export function RegisterPage() {
  const { register } = useAuth();
  const { mergeGuestCartAfterAuth } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const redirectPath = searchParams.get('redirect');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.');
      return;
    }
    setSubmitting(true);
    try {
      await register(form);
      await mergeGuestCartAfterAuth();
      showToast('Đăng ký tài khoản thành công!', 'success');
      navigate(redirectPath || '/products');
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
          <img
            src="/logo.png"
            alt="Kasa Shop"
            className="mx-auto mb-3 h-11 w-auto object-contain"
          />
          <h1 className="font-serif text-2xl font-bold">
            Đăng ký tài khoản Kasa Shop
          </h1>
          <p className="mt-1 text-sm text-[#5C4750]">
            Lưu địa chỉ giao hàng và theo dõi mọi đơn hàng của bạn
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#2D1E24]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">Họ và tên</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Nguyễn Minh Anh"
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Số điện thoại
            </label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="0901234567"
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Mật khẩu (tối thiểu 8 ký tự, gồm chữ và số)
            </label>
            <PasswordInput
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Xác nhận mật khẩu
            </label>
            <PasswordInput
              required
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
              className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3.5 py-2.5 text-sm focus:border-[#B84A69] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="kasa-btn-primary flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm"
          >
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Đang xử lý...' : 'Đăng ký'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-[#5C4750]">
          Đã có tài khoản?{' '}
          <Link
            to={
              redirectPath
                ? `/login?redirect=${encodeURIComponent(redirectPath)}`
                : '/login'
            }
            className="font-semibold text-[#B84A69] hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}
