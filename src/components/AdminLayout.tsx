import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Tags,
  Users,
  X,
} from 'lucide-react';

const SIDEBAR_STORAGE_KEY = 'kasa_admin_sidebar_collapsed';

function readCollapsedPreference(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function saveCollapsedPreference(value: boolean) {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(value));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

interface SidebarNavContentProps {
  collapsed: boolean;
  goodsMenuOpen: boolean;
  onToggleGoodsMenu: () => void;
  onNavigate?: () => void;
}

function SidebarNavContent({
  collapsed,
  goodsMenuOpen,
  onToggleGoodsMenu,
  onNavigate,
}: SidebarNavContentProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const isDashboardActive = location.pathname === '/admin';
  const isGoodsRoute = location.pathname === '/admin/goods';
  const currentGoodsTab = new URLSearchParams(location.search).get('tab');
  const isProductsSubActive =
    isGoodsRoute && currentGoodsTab !== 'categories';
  const isCategoriesSubActive =
    isGoodsRoute && currentGoodsTab === 'categories';
  const isOrdersActive = location.pathname.startsWith('/admin/orders');
  const isUsersActive = location.pathname.startsWith('/admin/users');

  const itemClass = (active: boolean) =>
    `flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
      collapsed ? 'justify-center px-2' : ''
    } ${
      active
        ? 'border-[#EFA8B8] bg-[#FFCED8] font-semibold text-[#2D1E24] shadow-2xs'
        : 'border-transparent text-[#5C4750] hover:bg-[#FFDDDD]/70 hover:text-[#2D1E24]'
    }`;

  const subItemClass = (active: boolean) =>
    `flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
      active
        ? 'border-[#EFA8B8] bg-[#FFCED8]/85 font-semibold text-[#2D1E24]'
        : 'border-transparent text-[#5C4750] hover:bg-[#FFDDDD]/60 hover:text-[#2D1E24]'
    }`;

  return (
    <nav aria-label="Menu quản trị" className="space-y-1.5">
      <Link
        to="/admin"
        onClick={onNavigate}
        title={collapsed ? 'Tổng quan' : undefined}
        className={itemClass(isDashboardActive)}
      >
        <LayoutDashboard className="h-4 w-4 shrink-0 text-[#B84A69]" />
        {!collapsed && <span>Tổng quan</span>}
      </Link>

      <div>
        <button
          type="button"
          onClick={() => {
            if (collapsed) {
              navigate('/admin/goods?tab=products');
              onNavigate?.();
              return;
            }
            onToggleGoodsMenu();
          }}
          aria-expanded={!collapsed ? goodsMenuOpen : undefined}
          title={collapsed ? 'Quản lý Hàng hóa' : undefined}
          className={`w-full ${itemClass(isGoodsRoute)} ${
            !collapsed ? 'justify-between' : ''
          }`}
        >
          <span className="flex items-center gap-3">
            <Boxes className="h-4 w-4 shrink-0 text-[#B84A69]" />
            {!collapsed && <span>Hàng hóa</span>}
          </span>
          {!collapsed &&
            (goodsMenuOpen ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-[#5C4750]" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-[#5C4750]" />
            ))}
        </button>

        {!collapsed && goodsMenuOpen && (
          <div className="mt-1 ml-4 space-y-1 border-l-2 border-[#F3D4DA] pl-3">
            <Link
              to="/admin/goods?tab=products"
              onClick={onNavigate}
              className={subItemClass(isProductsSubActive)}
            >
              <Package className="h-3.5 w-3.5 shrink-0 text-[#B84A69]" />
              <span>Sản phẩm</span>
            </Link>
            <Link
              to="/admin/goods?tab=categories"
              onClick={onNavigate}
              className={subItemClass(isCategoriesSubActive)}
            >
              <Tags className="h-3.5 w-3.5 shrink-0 text-[#B84A69]" />
              <span>Danh mục</span>
            </Link>
          </div>
        )}
      </div>

      <Link
        to="/admin/orders"
        onClick={onNavigate}
        title={collapsed ? 'Đơn hàng' : undefined}
        className={itemClass(isOrdersActive)}
      >
        <ClipboardList className="h-4 w-4 shrink-0 text-[#B84A69]" />
        {!collapsed && <span>Đơn hàng</span>}
      </Link>

      <Link
        to="/admin/users"
        onClick={onNavigate}
        title={collapsed ? 'Người dùng' : undefined}
        className={itemClass(isUsersActive)}
      >
        <Users className="h-4 w-4 shrink-0 text-[#B84A69]" />
        {!collapsed && <span>Người dùng</span>}
      </Link>
    </nav>
  );
}

export function AdminLayout({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<boolean>(readCollapsedPreference);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [goodsMenuOpen, setGoodsMenuOpen] = useState(
    () => location.pathname === '/admin/goods',
  );

  useEffect(() => {
    if (location.pathname === '/admin/goods') {
      setGoodsMenuOpen(true);
    }
  }, [location.pathname]);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname, location.search]);

  const handleToggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      saveCollapsedPreference(next);
      return next;
    });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Desktop Sidebar */}
        <aside
          className={`kasa-card hidden shrink-0 self-start transition-all duration-200 lg:sticky lg:top-20 lg:flex lg:flex-col ${
            collapsed ? 'w-[76px] p-3' : 'w-64 p-4'
          }`}
        >
          <div
            className={`mb-3 flex items-center border-b border-[#F3D4DA] pb-3 ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            {!collapsed && (
              <span className="text-xs font-bold uppercase tracking-wider text-[#5C4750]">
                Menu quản trị
              </span>
            )}
            <button
              type="button"
              onClick={handleToggleCollapse}
              aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              className="rounded-lg p-1.5 text-[#5C4750] transition-colors hover:bg-[#FFDDDD] hover:text-[#2D1E24]"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>

          <SidebarNavContent
            collapsed={collapsed}
            goodsMenuOpen={goodsMenuOpen}
            onToggleGoodsMenu={() => setGoodsMenuOpen((prev) => !prev)}
          />
        </aside>

        {/* Mobile Drawer */}
        {mobileDrawerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu quản trị"
            className="fixed inset-0 z-50 flex lg:hidden"
          >
            <div
              onClick={() => setMobileDrawerOpen(false)}
              className="fixed inset-0 bg-[#2D1E24]/45"
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-[#F3D4DA] bg-[#FFFDF8] p-4 shadow-xl">
              <div className="mb-4 flex items-center justify-between border-b border-[#F3D4DA] pb-3">
                <span className="font-serif text-base font-bold text-[#2D1E24]">
                  Menu quản trị
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Đóng menu quản trị"
                  className="rounded-full p-1.5 text-[#5C4750] hover:bg-[#FFDDDD] hover:text-[#2D1E24]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto">
                <SidebarNavContent
                  collapsed={false}
                  goodsMenuOpen={goodsMenuOpen}
                  onToggleGoodsMenu={() => setGoodsMenuOpen((prev) => !prev)}
                  onNavigate={() => setMobileDrawerOpen(false)}
                />
              </div>
            </aside>
          </div>
        )}

        {/* Main Dashboard Content */}
        <div className="min-w-0 flex-1">
          <div className="kasa-card mb-6 bg-gradient-to-r from-[#FFFDF8] via-[#FFDDDD]/40 to-[#FFE8C4]/55 p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMobileDrawerOpen(true)}
                    aria-label="Mở menu quản trị"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#F0CFA0] bg-[#FFFDF8] px-3 py-1 text-xs font-semibold text-[#2D1E24] hover:bg-[#FFDDDD] lg:hidden"
                  >
                    <Menu className="h-3.5 w-3.5 text-[#B84A69]" />
                    Menu
                  </button>
                  <span className="inline-block rounded-full bg-[#FFCED8] px-3 py-0.5 text-xs font-semibold text-[#2D1E24]">
                    Cổng quản trị Kasa Shop
                  </span>
                </div>
                <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
                  {title}
                </h1>
                <p className="mt-1 text-sm text-[#5C4750]">{subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                {actions}
                <Link
                  to="/"
                  className="kasa-btn-secondary inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Về cửa hàng
                </Link>
              </div>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
