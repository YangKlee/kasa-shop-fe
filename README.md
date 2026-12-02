# Kasa Shop — Website Bán Ô Trực Tuyến (`kasa-shop-fe`)

Ứng dụng thương mại điện tử bán ô chuyên biệt **Kasa Shop** xây dựng theo kiến trúc **thuần Frontend SPA** (không sử dụng Backend), lưu trữ bền vững bằng `window.localStorage` kết hợp bộ dữ liệu mẫu JSON tách theo thực thể (`src/data/*.json`) và **49 ảnh minh họa SVG cục bộ** hoạt động hoàn toàn ngoại tuyến.

## Công nghệ sử dụng

- **Core:** React 19 + TypeScript + Vite 6
- **Styling:** Tailwind CSS v4
- **Routing & Icons:** React Router DOM + Lucide React
- **Testing:** Vitest + jsdom

## Bảng màu thương hiệu

| Vai trò | Mã màu | Mô tả |
| :--- | :--- | :--- |
| Accent chính / CTA | `#FFCED8` | Hồng đào sakura pastel |
| Nền phụ / Hover | `#FFDDDD` | Hồng phấn dịu |
| Nền trang chính | `#FFF4DE` | Kem ấm sáng |
| Khối nhấn / Thẻ nổi bật | `#FFE8C4` | Kem mơ ấm |

Kết hợp hệ màu chữ tối tương phản cao (`#2D1E24`, `#5C4750`) và bề mặt thẻ `#FFFDF8`.

## Tài khoản Demo & Dữ liệu mẫu

- **Khách hàng Demo:** `customer@kasashop.vn` / `Customer123!` (hỗ trợ nút **"Điền nhanh tài khoản Demo"** trên trang `/login`).
- **Dữ liệu khởi tạo (`src/data/*.json`):**
  - `categories.json`: 4 danh mục ô (`CAT-01`..`CAT-04`).
  - `products.json`: 16 sản phẩm ô 1-SKU (`KASA-001`..`KASA-016`) kèm mô tả, thông số và giá bán VND.
  - `users.json`: 1 tài khoản khách hàng Demo.
  - `orders.json`: 3 đơn hàng mẫu (`COMPLETED`, `SHIPPING`, `PENDING`).
- **Ảnh minh họa ngoại tuyến (`public/images/products/`):** 48 ảnh SVG (3 góc nhìn/sản phẩm) + `fallback.svg`.
- **Khôi phục dữ liệu mẫu:** Nút **"Khôi phục dữ liệu mẫu"** ở Footer kèm hộp thoại xác nhận để đưa toàn bộ `localStorage` về đúng dữ liệu gốc ban đầu.

## Lệnh chạy & Kiểm chứng

```bash
npm install
npm run dev       # Chạy ứng dụng tại http://localhost:5173
npm run typecheck # Kiểm tra kiểu TypeScript (tsc --noEmit)
npm test          # Chạy bộ unit test Vitest (10/10 test cases)
npm run build     # Đóng gói bản production vào thư mục dist/
```
