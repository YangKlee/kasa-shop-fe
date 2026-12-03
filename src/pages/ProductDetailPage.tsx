import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { getProductBySlug } from '../services/catalogService';
import type { ProductWithCategory } from '../types';
import {
  formatVND,
  getCanopyMaterialLabel,
  getFrameMaterialLabel,
  getProductColorMeta,
  getProductThumbnail,
  handleProductImageError,
  resolveMediaUrl,
} from '../utils/format';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { addToCart } = useCart();

  const [product, setProduct] = useState<ProductWithCategory | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<ProductWithCategory[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedImage, setSelectedImage] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (!slug) {
      setProduct(null);
      setRelatedProducts([]);
      setError('Sản phẩm không tồn tại.');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setError('');

    getProductBySlug(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setRelatedProducts(res.relatedProducts);
        setSelectedImage(getProductThumbnail(res.product.images));
        setQuantity(1);
      })
      .catch((err) => {
        if (!active) return;
        setProduct(null);
        setRelatedProducts([]);
        setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center text-sm text-[#5C4750]">
        Đang tải thông tin sản phẩm...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <div className="kasa-card p-8 text-center">
          <h1 className="font-serif text-2xl font-bold">
            Không tìm thấy sản phẩm
          </h1>
          <p className="mt-2 text-sm text-[#5C4750]">
            {error || 'Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.'}
          </p>
          <Link
            to="/products"
            className="kasa-btn-primary mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại danh sách sản phẩm
          </Link>
        </div>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const productColors =
    product.colors.length > 0 ? product.colors : (['BLACK'] as const);

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5C4750] hover:text-[#2D1E24]"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại danh sách sản phẩm
      </Link>

      <div className="kasa-card grid gap-8 p-6 sm:p-8 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-3">
          <div className="aspect-square overflow-hidden rounded-2xl border border-[#F0CFA0] bg-[#FFF4DE]">
            <img
              src={selectedImage || getProductThumbnail(product.images)}
              alt={product.name}
              onError={handleProductImageError}
              className="h-full w-full object-cover"
            />
          </div>
          {product.images.length > 1 && (
            <div className="flex flex-wrap gap-2.5">
              {product.images.map((img, idx) => {
                const resolved = resolveMediaUrl(img.imageUrl);
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setSelectedImage(resolved)}
                    className={`h-16 w-16 overflow-hidden rounded-xl border-2 transition-colors ${
                      selectedImage === resolved
                        ? 'border-[#B84A69]'
                        : 'border-[#F3D4DA] opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolved}
                      alt={`${product.name} góc ${idx + 1}`}
                      onError={handleProductImageError}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Info & Specs */}
        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/products?category=${encodeURIComponent(product.category.slug)}`}
              className="rounded-full bg-[#FFE8C4] px-3 py-1 text-xs font-semibold text-[#2D1E24]"
            >
              {product.category.name}
            </Link>
            <span className="rounded-full bg-[#FFDDDD] px-3 py-1 text-xs font-medium text-[#5C4750]">
              SKU: {product.skuCode}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-bold text-[#2D1E24]">
            {product.name}
          </h1>

          <div className="mt-4 flex items-baseline gap-4">
            <span className="text-3xl font-bold text-[#B84A69]">
              {formatVND(product.price)}
            </span>
            {outOfStock ? (
              <span className="rounded-full bg-rose-100 px-3 py-0.5 text-xs font-semibold text-rose-900">
                Hết hàng
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Còn {product.stock} chiếc
              </span>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-[#5C4750]">
            {product.description}
          </p>

          {/* Technical Specifications */}
          <div className="mt-6 rounded-2xl border border-[#F0CFA0] bg-[#FFF4DE]/70 p-4">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-[#2D1E24]">
              Thông số sản phẩm
            </h2>
            <dl className="grid grid-cols-1 gap-y-2.5 text-sm sm:grid-cols-2 sm:gap-x-4">
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#5C4750]">Màu sắc</dt>
                <dd className="mt-1 flex flex-wrap gap-1.5">
                  {productColors.map((c) => {
                    const meta = getProductColorMeta(c);
                    return (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#F0CFA0] bg-[#FFFDF8] px-2.5 py-0.5 text-xs font-medium text-[#2D1E24]"
                      >
                        <span
                          aria-hidden="true"
                          className="inline-block h-3 w-3 shrink-0 rounded-full border border-[#2D1E24]/25"
                          style={{ background: meta.swatchBackground }}
                        />
                        <span>{meta.label}</span>
                      </span>
                    );
                  })}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C4750]">Chất liệu tán</dt>
                <dd className="font-medium">
                  {getCanopyMaterialLabel(product.canopyMaterial)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C4750]">Chất liệu khung</dt>
                <dd className="font-medium">
                  {getFrameMaterialLabel(product.frameMaterial)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C4750]">Trọng lượng</dt>
                <dd className="font-medium">{product.weightGrams}g</dd>
              </div>
              <div>
                <dt className="text-xs text-[#5C4750]">Kích thước</dt>
                <dd className="font-medium">{product.dimensions}</dd>
              </div>
            </dl>
          </div>

          {/* Quantity & Add to cart */}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full border border-[#F0CFA0] bg-[#FFF4DE] p-1">
              <button
                type="button"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Giảm số lượng"
                className="rounded-full p-2 hover:bg-[#FFDDDD] disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold">
                {outOfStock ? 0 : quantity}
              </span>
              <button
                type="button"
                disabled={outOfStock || quantity >= product.stock}
                onClick={() =>
                  setQuantity((q) => Math.min(product.stock, q + 1))
                }
                aria-label="Tăng số lượng"
                className="rounded-full p-2 hover:bg-[#FFDDDD] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => void addToCart(product, quantity)}
              className="kasa-btn-primary inline-flex flex-1 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                {outOfStock ? 'Sản phẩm tạm hết hàng' : 'Thêm vào giỏ hàng'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section>
          <h2 className="mb-5 font-serif text-2xl font-bold">
            Sản phẩm cùng danh mục
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
