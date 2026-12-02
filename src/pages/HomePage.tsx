import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Sun,
  Truck,
  Umbrella,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useAuth } from '../context/AuthContext';
import {
  getActiveCategories,
  queryProducts,
} from '../services/catalogService';

export function HomePage() {
  const { dataVersion } = useAuth();

  const categories = useMemo(() => {
    void dataVersion;
    return getActiveCategories();
  }, [dataVersion]);

  const featuredProducts = useMemo(() => {
    void dataVersion;
    return queryProducts({ limit: 8, sort: 'newest' }).items;
  }, [dataVersion]);

  return (
    <div className="space-y-14 pb-8">
      {/* Hero Banner */}
      <section className="border-b border-[#F3D4DA] bg-gradient-to-br from-[#FFF4DE] via-[#FFDDDD]/70 to-[#FFCED8]/80">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-16">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFE8C4] px-3.5 py-1 text-xs font-semibold text-[#2D1E24]">
              <Sparkles className="h-3.5 w-3.5 text-[#B84A69]" />
              Bộ sưu tập Kasa Shop 2026
            </span>
            <h1 className="mt-4 font-serif text-4xl leading-tight font-bold text-[#2D1E24] sm:text-5xl">
              Che chở nhẹ nhàng dưới mọi cơn mưa và nắng gắt
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5C4750]">
              Khám phá bộ sưu tập ô gấp gọn siêu nhẹ, ô cán dài cổ điển, ô chống
              nắng tia UV UPF 50+ và ô trong suốt nghệ thuật lấy cảm hứng từ
              Nhật Bản.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/products"
                className="kasa-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm"
              >
                <span>Khám phá sản phẩm</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/about"
                className="kasa-btn-secondary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm"
              >
                <span>Câu chuyện Kasa Shop</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="kasa-card overflow-hidden bg-[#FFE8C4]/70 p-4">
              <img
                src="/images/products/kasa-009-main.svg"
                alt="Ô chống nắng Kasa UV-Shield Pro"
                className="aspect-square w-full rounded-xl object-cover"
              />
            </div>
            <div className="kasa-card mt-6 overflow-hidden bg-[#FFDDDD]/70 p-4">
              <img
                src="/images/products/kasa-014-main.svg"
                alt="Ô hoa anh đào Kasa Sakura"
                className="aspect-square w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Brand Commitments Strip */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-start gap-3 rounded-2xl border border-[#F0CFA0] bg-[#FFE8C4]/65 p-4">
            <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#B84A69]" />
            <div>
              <h2 className="text-sm font-bold">Miễn phí vận chuyển</h2>
              <p className="mt-0.5 text-xs text-[#5C4750]">
                Freeship toàn quốc cho đơn hàng từ 500.000 ₫ (chỉ 30.000 ₫ cho
                đơn nhỏ hơn).
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-[#F3D4DA] bg-[#FFDDDD]/65 p-4">
            <Sun className="mt-0.5 h-5 w-5 shrink-0 text-[#B84A69]" />
            <div>
              <h2 className="text-sm font-bold">Chống tia UV & Chống thấm</h2>
              <p className="mt-0.5 text-xs text-[#5C4750]">
                Vải Pongee mật độ cao, lớp phủ UPF 50+ cản 99% tia UVA/UVB.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-[#EFA8B8] bg-[#FFCED8]/50 p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#B84A69]" />
            <div>
              <h2 className="text-sm font-bold">Khung nan bền gió</h2>
              <p className="mt-0.5 text-xs text-[#5C4750]">
                Hợp kim nhôm, sợi carbon và sợi thủy tinh đàn hồi bền bỉ.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold sm:text-3xl">
              Danh mục nổi bật
            </h2>
            <p className="mt-1 text-sm text-[#5C4750]">
              Chọn dòng ô phù hợp nhất với nhu cầu di chuyển hằng ngày của bạn
            </p>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-[#B84A69] hover:underline"
          >
            Xem tất cả →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat, idx) => {
            const bgClasses = [
              'bg-[#FFE8C4]/75',
              'bg-[#FFDDDD]/75',
              'bg-[#FFCED8]/60',
              'bg-[#FFFDF8]',
            ];
            return (
              <Link
                key={cat.id}
                to={`/products?category=${encodeURIComponent(cat.slug)}`}
                className={`kasa-card flex flex-col justify-between p-5 transition-transform duration-150 hover:-translate-y-0.5 ${bgClasses[idx % bgClasses.length]}`}
              >
                <div>
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFDF8] text-[#B84A69] shadow-xs">
                    <Umbrella className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#2D1E24]">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5C4750]">
                    {cat.description}
                  </p>
                </div>
                <p className="mt-4 text-xs font-semibold text-[#B84A69]">
                  {cat.activeProductCount} sản phẩm →
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="font-serif text-2xl font-bold sm:text-3xl">
              Sản phẩm nổi bật & Mới về
            </h2>
            <p className="mt-1 text-sm text-[#5C4750]">
              Những mẫu ô được yêu thích và đặt mua nhiều nhất tại Kasa Shop
            </p>
          </div>
          <Link
            to="/products"
            className="text-sm font-semibold text-[#B84A69] hover:underline"
          >
            Tất cả sản phẩm →
          </Link>
        </div>

        {featuredProducts.length === 0 ? (
          <div className="kasa-card p-8 text-center text-sm text-[#5C4750]">
            Hiện chưa có sản phẩm nào đang mở bán.
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
