import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Umbrella,
  ShoppingBag,
  Search,
  User as UserIcon,
  LogOut,
  Menu,
  X,
  Package,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, resetDemoData } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    navigate(
      trimmed
        ? `/products?keyword=${encodeURIComponent(trimmed)}`
        : '/products',
    );
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/');
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setResetModalOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#FFCED8] text-[#2D1E24]'
        : 'text-[#2D1E24] hover:bg-[#FFDDDD]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF4DE] text-[#2D1E24]">
      <header className="sticky top-0 z-40 border-b border-[#F3D4DA] bg-[#FFFDF8]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="rounded-lg p-1.5 hover:bg-[#FFDDDD] lg:hidden"
              aria-label="Mở menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>

            <Link
              to="/"
              className="flex items-center gap-2 font-serif text-xl font-bold tracking-tight text-[#2D1E24]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFCED8] text-[#2D1E24] shadow-xs">
                <Umbrella className="h-5 w-5" />
              </span>
              <span>Kasa Shop</span>
            </Link>
          </div>

          <nav className="hidden items-center gap-1 lg:flex">
            <NavLink to="/" end className={navLinkClass}>
              Trang chủ
            </NavLink>
            <NavLink to="/about" className={navLinkClass}>
              Giới thiệu
            </NavLink>
            <NavLink to="/products" className={navLinkClass}>
              Sản phẩm
            </NavLink>
          </nav>

          <form
            onSubmit={handleSearch}
            className="hidden max-w-xs flex-1 items-center rounded-full border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-1.5 md:flex"
          >
            <Search className="mr-2 h-4 w-4 text-[#5C4750]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm ô gấp gọn, chống UV..."
              className="w-full bg-transparent text-sm text-[#2D1E24] placeholder:text-[#5C4750] focus:outline-none"
            />
          </form>

          <div className="flex items-center gap-2">
            <Link
              to="/cart"
              className="relative flex items-center gap-1.5 rounded-full border border-[#F0CFA0] bg-[#FFE8C4] px-3.5 py-1.5 text-sm font-medium text-[#2D1E24] transition-colors hover:bg-[#FFDDDD]"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFCED8] px-1.5 text-xs font-bold text-[#2D1E24]">
                {cart.totalQuantity}
              </span>
            </Link>

            {!user ? (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="rounded-full px-3.5 py-1.5 text-sm font-medium hover:bg-[#FFDDDD]"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="kasa-btn-primary rounded-full px-4 py-1.5 text-sm"
                >
                  Đăng ký
                </Link>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/account/orders"
                  className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium hover:bg-[#FFDDDD]"
                >
                  <Package className="h-4 w-4" />
                  Đơn hàng
                </Link>

                <Link
                  to="/account/profile"
                  className="flex items-center gap-1.5 rounded-full bg-[#FFDDDD] px-3 py-1.5 text-sm font-medium text-[#2D1E24] hover:bg-[#FFCED8]"
                >
                  <UserIcon className="h-4 w-4" />
                  <span className="max-w-28 truncate">{user.fullName}</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                  className="rounded-full p-2 text-[#5C4750] hover:bg-[#FFDDDD] hover:text-[#2D1E24]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#F3D4DA] bg-[#FFFDF8] px-4 py-4 lg:hidden">
            <form
              onSubmit={handleSearch}
              className="mb-3 flex items-center rounded-full border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2"
            >
              <Search className="mr-2 h-4 w-4 text-[#5C4750]" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm sản phẩm ô..."
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </form>
            <div className="flex flex-col gap-1.5">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FFDDDD]"
              >
                Trang chủ
              </Link>
              <Link
                to="/about"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FFDDDD]"
              >
                Giới thiệu
              </Link>
              <Link
                to="/products"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FFDDDD]"
              >
                Sản phẩm
              </Link>
              {!user ? (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FFDDDD]"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg bg-[#FFCED8] px-3 py-2 text-sm font-semibold"
                  >
                    Đăng ký tài khoản
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/account/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FFDDDD]"
                  >
                    Đơn hàng của tôi
                  </Link>
                  <Link
                    to="/account/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#FFDDDD]"
                  >
                    Hồ sơ cá nhân ({user.fullName})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="rounded-lg px-3 py-2 text-left text-sm font-medium text-[#B84A69] hover:bg-[#FFDDDD]"
                  >
                    Đăng xuất
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-[#F3D4DA] bg-[#FFE8C4]/75">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
          <div>
            <div className="flex items-center gap-2 font-serif text-lg font-bold">
              <Umbrella className="h-5 w-5 text-[#B84A69]" />
              <span>Kasa Shop</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4750]">
              Cửa hàng chuyên biệt các dòng ô gấp gọn, ô cán dài cổ điển, ô
              chống nắng tia UV và ô nghệ thuật kiểu Nhật.
            </p>
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFFDF8] px-3.5 py-1.5 text-xs font-semibold text-[#2D1E24] transition-colors hover:bg-[#FFCED8]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#B84A69]" />
              Khôi phục dữ liệu mẫu
            </button>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1E24]">
              Điều hướng nhanh
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm text-[#5C4750]">
              <li>
                <Link to="/" className="hover:text-[#2D1E24] hover:underline">
                  Trang chủ
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#2D1E24] hover:underline"
                >
                  Giới thiệu thương hiệu
                </Link>
              </li>
              <li>
                <Link
                  to="/products"
                  className="hover:text-[#2D1E24] hover:underline"
                >
                  Danh mục sản phẩm
                </Link>
              </li>
              <li>
                <Link
                  to="/cart"
                  className="hover:text-[#2D1E24] hover:underline"
                >
                  Giỏ hàng
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#2D1E24]">
              Liên hệ & Chính sách
            </h3>
            <ul className="mt-3 space-y-1.5 text-sm text-[#5C4750]">
              <li>128 Nguyễn Trãi, Thanh Xuân, Hà Nội</li>
              <li>Hotline: 0912 345 678 (08:30 – 21:00)</li>
              <li>Email: support@kasashop.vn</li>
              <li className="font-semibold text-[#2D1E24]">
                Miễn phí vận chuyển cho đơn từ 500.000 ₫
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#F0CFA0] bg-[#FFDDDD]/55 py-3 text-center text-xs text-[#5C4750]">
          © 2026 Kasa Shop — Cửa hàng ô dù chuyên biệt (Demo lưu trữ cục bộ
          trên trình duyệt).
        </div>
      </footer>

      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div className="kasa-card w-full max-w-md p-6">
            <h2 className="font-serif text-xl font-bold text-[#2D1E24]">
              Khôi phục dữ liệu mẫu?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#5C4750]">
              Thao tác này sẽ xóa các đơn hàng mới, tài khoản tự đăng ký, giỏ
              hàng hiện tại trong trình duyệt và nạp lại đúng 4 danh mục, 16 sản
              phẩm, tài khoản Demo và 3 đơn hàng mẫu ban đầu.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="kasa-btn-secondary rounded-full px-4 py-2 text-sm"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="kasa-btn-primary rounded-full px-4 py-2 text-sm"
              >
                Đồng ý khôi phục
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
