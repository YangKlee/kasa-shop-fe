import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowLeft, Boxes, ClipboardList, Users } from 'lucide-react';

const ADMIN_TABS = [
  {
    to: '/admin/goods',
    label: 'Quản lý Hàng hóa',
    icon: Boxes,
  },
  {
    to: '/admin/orders',
    label: 'Quản lý Đơn hàng',
    icon: ClipboardList,
  },
  {
    to: '/admin/users',
    label: 'Quản lý Người dùng',
    icon: Users,
  },
];

export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="kasa-card mb-6 bg-gradient-to-r from-[#FFFDF8] via-[#FFDDDD]/45 to-[#FFE8C4]/65 p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-block rounded-full bg-[#FFCED8] px-3 py-0.5 text-xs font-semibold text-[#2D1E24]">
              Cổng quản trị Kasa Shop
            </span>
            <h1 className="mt-2 font-serif text-2xl font-bold sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-[#5C4750]">{subtitle}</p>
          </div>
          <Link
            to="/"
            className="kasa-btn-secondary inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-4 py-2 text-xs md:self-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về cửa hàng
          </Link>
        </div>

        <nav className="mt-5 flex flex-wrap gap-2 border-t border-[#F3D4DA] pt-4">
          {ADMIN_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                className={({ isActive }) =>
                  `inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#2D1E24]'
                      : 'border-[#F0CFA0] bg-[#FFFDF8] text-[#5C4750] hover:bg-[#FFDDDD]'
                  }`
                }
              >
                <Icon className="h-4 w-4 text-[#B84A69]" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {children}
    </div>
  );
}
