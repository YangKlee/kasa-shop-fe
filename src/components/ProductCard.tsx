import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../context/CartContext';
import type { ProductWithCategory } from '../types';
import {
  formatVND,
  getCanopyMaterialLabel,
  getFrameMaterialLabel,
  getProductColorMeta,
  getProductThumbnail,
  handleProductImageError,
} from '../utils/format';

export function ProductCard({ product }: { product: ProductWithCategory }) {
  const { addToCart } = useCart();
  const thumb = getProductThumbnail(product.images);
  const colors = product.colors.length > 0 ? product.colors : ['BLACK'];
  const colorLabels = colors.map((c) => getProductColorMeta(c).label).join(', ');
  const outOfStock = product.stock <= 0;

  return (
    <div className="kasa-card flex flex-col overflow-hidden transition-transform duration-200 hover:-translate-y-0.5">
      <Link
        to={`/products/${product.slug}`}
        className="relative block aspect-square overflow-hidden bg-[#FFF4DE]"
      >
        <img
          src={thumb}
          alt={product.name}
          onError={handleProductImageError}
          className="h-full w-full object-cover"
        />
        <span className="absolute top-3 left-3 rounded-full border border-[#F0CFA0] bg-[#FFE8C4]/95 px-2.5 py-0.5 text-xs font-medium text-[#2D1E24]">
          {product.category.name}
        </span>
        {outOfStock && (
          <span className="absolute top-3 right-3 rounded-full bg-[#2D1E24]/90 px-2.5 py-0.5 text-xs font-semibold text-[#FFF4DE]">
            Hết hàng
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <Link
          to={`/products/${product.slug}`}
          className="line-clamp-2 text-base font-semibold text-[#2D1E24] hover:text-[#B84A69]"
        >
          {product.name}
        </Link>
        <div
          className="mt-1.5 flex items-center gap-1.5 text-xs text-[#5C4750]"
          title={`Màu: ${colorLabels}`}
        >
          <span className="inline-flex shrink-0 items-center gap-1">
            {colors.map((c) => (
              <span
                key={c}
                aria-hidden="true"
                className="inline-block h-3 w-3 rounded-full border border-[#2D1E24]/25"
                style={{ background: getProductColorMeta(c).swatchBackground }}
              />
            ))}
          </span>
          <span className="truncate">Màu: {colorLabels}</span>
        </div>
        <p
          className="mt-0.5 truncate text-[11px] text-[#5C4750]"
          title={`Tán: ${getCanopyMaterialLabel(product.canopyMaterial)} • Khung: ${getFrameMaterialLabel(product.frameMaterial)}`}
        >
          {getCanopyMaterialLabel(product.canopyMaterial)} •{' '}
          {getFrameMaterialLabel(product.frameMaterial)}
        </p>
        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-[#5C4750]">
          {product.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2 pt-2">
          <div>
            <p className="text-base font-bold text-[#B84A69]">
              {formatVND(product.price)}
            </p>
            <p className="text-[11px] text-[#5C4750]">
              {outOfStock ? 'Tạm hết hàng' : `Còn ${product.stock} chiếc`}
            </p>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, 1)}
            title={outOfStock ? 'Sản phẩm hết hàng' : 'Thêm vào giỏ hàng'}
            className="kasa-btn-primary inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{outOfStock ? 'Hết' : 'Thêm giỏ'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
