# Kasa Shop — Frontend Web Application (`kasa-shop-fe`)

Ứng dụng Web SPA cho cửa hàng ô (dù) trực tuyến **Kasa Shop**, xây dựng bằng **React 19 + TypeScript + Vite + Tailwind CSS v4** với bảng màu pastel thương hiệu (`#FFCED8`, `#FFDDDD`, `#FFF4DE`, `#FFE8C4`), kết nối trực tiếp với RESTful API **Backend (`kasa-shop-be`) + MySQL 8** (không sử dụng dữ liệu mẫu).

## Tính năng chính

- **Storefront công khai:** Trang chủ (`/`), Giới thiệu (`/about`), Danh sách sản phẩm (`/products` — tìm kiếm, lọc danh mục & khoảng giá VND, sắp xếp, phân trang), Chi tiết sản phẩm 1-SKU (`/products/:slug`).
- **Giỏ hàng & Đồng bộ giỏ:** Lưu giỏ tạm Guest trên `localStorage` (`kasa_guest_cart`), tự động gộp lên MySQL qua `POST /api/v1/cart/merge` ngay khi đăng nhập/đăng ký.
- **Tài khoản & Checkout 2 bước:** Đăng nhập/Đăng ký JWT (`Access Token` + xoay vòng `Refresh Token`), Hồ sơ & Đổi mật khẩu (`/account/profile`), Lịch sử & Hủy đơn `PENDING` (`/account/orders`), Đặt hàng (`/checkout`) và Thanh toán mock (`/payment` — `COD` & `BANK_TRANSFER` kèm mã QR SVG nội bộ).
- **Cổng quản trị Admin Portal (`/admin/*`):**
  - `/admin/goods`: Quản lý Danh mục, Sản phẩm 1-SKU, Tồn kho nhanh, Upload ảnh từ máy hoặc nhập URL.
  - `/admin/orders`: Tìm/lọc đơn hàng, chuyển trạng thái theo vòng đời, duyệt thanh toán mock, hủy đơn hoàn kho.
  - `/admin/users`: Quản lý tài khoản, phân quyền `ADMIN`/`CUSTOMER`, khóa/mở khóa bảo vệ Admin hoạt động cuối cùng.

## Khởi chạy cục bộ

1. Khởi chạy Backend `kasa-shop-be` (cổng mặc định `http://localhost:4000`).
2. Cấu hình tệp `.env` từ `.env.example` (hoặc tạo `.env.development` cho môi trường dev — đã được `.gitignore` bỏ qua):
   ```bash
   cp .env.example .env
   ```
   Mặc định `VITE_API_URL=http://localhost:4000/api/v1`. Khi chạy `npm run dev`, Vite sẽ tự ưu tiên nạp biến từ `.env.development`, còn `npm run build` tiếp tục dùng `.env`.
3. Cài đặt và chạy dev server:
   ```bash
   npm install
   npm run dev
   ```

## Kiểm thử & Build

```bash
npm run typecheck
npm test
npm run build
```
