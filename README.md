# Kasa Shop — Website Bán Ô Trực Tuyến (`kasa-shop-fe`)

Ứng dụng thương mại điện tử bán ô chuyên biệt **Kasa Shop** xây dựng theo kiến trúc **thuần Frontend SPA** (không sử dụng Backend), lưu trữ bền vững bằng `window.localStorage` kết hợp bộ dữ liệu mẫu JSON tách theo thực thể (`src/data/*.json`) và bộ ảnh minh họa SVG cục bộ hoạt động hoàn toàn ngoại tuyến.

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
- **Dữ liệu khởi tạo:** 4 danh mục (`CAT-01`..`CAT-04`), 16 sản phẩm ô 1-SKU (`KASA-001`..`KASA-016`), 3 đơn hàng mẫu và bộ ảnh SVG cục bộ tại `public/images/products/`.
- **Khôi phục dữ liệu mẫu:** Nút **"Khôi phục dữ liệu mẫu"** ở Footer giúp đưa toàn bộ `localStorage` về trạng thái gốc ban đầu.

## Lệnh chạy dự án

```bash
npm install
npm run dev       # Chạy giao diện phát triển tại http://localhost:5173
npm run typecheck # Kiểm tra kiểu TypeScript
npm test          # Chạy bộ unit test Vitest
npm run build     # Đóng gói bản production vào thư mục dist/
```
