import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import {
  getActiveCategories,
  queryProducts,
} from '../services/catalogService';
import type {
  CanopyMaterial,
  CategoryWithCount,
  FrameMaterial,
  Pagination,
  ProductColor,
  ProductWithCategory,
} from '../types';
import {
  CANOPY_MATERIAL_META,
  CANOPY_MATERIAL_OPTIONS,
  formatVND,
  FRAME_MATERIAL_META,
  FRAME_MATERIAL_OPTIONS,
  getCanopyMaterialLabel,
  getFrameMaterialLabel,
  getProductColorMeta,
  PRODUCT_COLOR_META,
  PRODUCT_COLOR_OPTIONS,
} from '../utils/format';

const DEFAULT_PRICE_CEILING = 1_000_000;
const PRICE_STEP = 10_000;

function parseEnumArrayParam<T extends string>(
  multiRaw: string | null,
  singleRaw: string | null,
  validMeta: Record<T, unknown>,
): T[] {
  const tokens = [
    ...(multiRaw ? multiRaw.split(',') : []),
    ...(singleRaw ? [singleRaw] : []),
  ]
    .map((item) => item.trim().toUpperCase())
    .filter((item): item is T => item in validMeta);

  return Array.from(new Set(tokens));
}

function toggleArrayItem<T extends string>(prev: T[], value: T): T[] {
  return prev.includes(value)
    ? prev.filter((item) => item !== value)
    : [...prev, value];
}

function MaterialFilterGroup<T extends string>({
  title,
  hint,
  options,
  selectedValues,
  onToggle,
}: {
  title: string;
  hint: string;
  options: Array<{ value: T; label: string }>;
  selectedValues: T[];
  onToggle: (value: T) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-2">
        <div>
          <span className="block text-sm font-bold text-[#2D1E24]">{title}</span>
          <span className="text-[11px] text-[#5C4750]">{hint}</span>
        </div>
        {selectedValues.length > 0 && (
          <span className="shrink-0 text-xs font-medium text-[#B84A69]">
            Đã chọn {selectedValues.length}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const selected = selectedValues.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onToggle(opt.value)}
              aria-pressed={selected}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                selected
                  ? 'border-[#B84A69] bg-[#FFCED8] font-semibold text-[#2D1E24]'
                  : 'border-[#F0CFA0] bg-[#FFF4DE]/60 text-[#5C4750] hover:bg-[#FFDDDD]'
              }`}
            >
              <span>{opt.label}</span>
              {selected && <Check className="h-3.5 w-3.5 text-[#B84A69]" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const keywordParam = searchParams.get('keyword') ?? '';
  const categoryParam = searchParams.get('category') ?? '';
  const colorsRawParam = searchParams.get('colors') ?? '';
  const singleColorRawParam = searchParams.get('color') ?? '';
  const canopyRawParam = searchParams.get('canopyMaterials') ?? '';
  const singleCanopyRawParam = searchParams.get('canopyMaterial') ?? '';
  const frameRawParam = searchParams.get('frameMaterials') ?? '';
  const singleFrameRawParam = searchParams.get('frameMaterial') ?? '';
  const minPriceParam = searchParams.get('minPrice') ?? '';
  const maxPriceParam = searchParams.get('maxPrice') ?? '';
  const sortParam =
    (searchParams.get('sort') as 'newest' | 'price_asc' | 'price_desc') ||
    'newest';
  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const colorsParam = useMemo(
    () =>
      parseEnumArrayParam(
        colorsRawParam,
        singleColorRawParam,
        PRODUCT_COLOR_META,
      ),
    [colorsRawParam, singleColorRawParam],
  );
  const colorsKey = colorsParam.join(',');

  const canopyMaterialsParam = useMemo(
    () =>
      parseEnumArrayParam(
        canopyRawParam,
        singleCanopyRawParam,
        CANOPY_MATERIAL_META,
      ),
    [canopyRawParam, singleCanopyRawParam],
  );
  const canopyMaterialsKey = canopyMaterialsParam.join(',');

  const frameMaterialsParam = useMemo(
    () =>
      parseEnumArrayParam(
        frameRawParam,
        singleFrameRawParam,
        FRAME_MATERIAL_META,
      ),
    [frameRawParam, singleFrameRawParam],
  );
  const frameMaterialsKey = frameMaterialsParam.join(',');

  const [keywordInput, setKeywordInput] = useState(keywordParam);
  const [priceCeiling, setPriceCeiling] = useState(DEFAULT_PRICE_CEILING);

  // Filter popup modal state
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [draftCategory, setDraftCategory] = useState('');
  const [draftColors, setDraftColors] = useState<ProductColor[]>([]);
  const [draftCanopyMaterials, setDraftCanopyMaterials] = useState<
    CanopyMaterial[]
  >([]);
  const [draftFrameMaterials, setDraftFrameMaterials] = useState<
    FrameMaterial[]
  >([]);
  const [draftMinPrice, setDraftMinPrice] = useState(0);
  const [draftMaxPrice, setDraftMaxPrice] = useState(DEFAULT_PRICE_CEILING);

  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [items, setItems] = useState<ProductWithCategory[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 12,
    totalItems: 0,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setKeywordInput(keywordParam);
  }, [keywordParam]);

  useEffect(() => {
    let active = true;
    getActiveCategories()
      .then((cats) => {
        if (active) setCategories(cats);
      })
      .catch(() => {
        // Error banner handled by main products query if backend is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const minP = minPriceParam !== '' ? Number(minPriceParam) : undefined;
    const maxP = maxPriceParam !== '' ? Number(maxPriceParam) : undefined;

    if (minP !== undefined && maxP !== undefined && minP > maxP) {
      setItems([]);
      setPagination({ page: 1, limit: 12, totalItems: 0, totalPages: 0 });
      setError('Giá tối thiểu không được lớn hơn giá tối đa.');
      setLoading(false);
      return;
    }

    queryProducts({
      keyword: keywordParam,
      categorySlug: categoryParam,
      colors: colorsParam,
      canopyMaterials: canopyMaterialsParam,
      frameMaterials: frameMaterialsParam,
      minPrice: minP,
      maxPrice: maxP,
      sort: sortParam,
      page: pageParam,
      limit: 12,
    })
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setPagination(res.pagination);
        const nextCeiling =
          res.priceRange?.max && res.priceRange.max >= DEFAULT_PRICE_CEILING
            ? res.priceRange.max
            : DEFAULT_PRICE_CEILING;
        setPriceCeiling(nextCeiling);
      })
      .catch((err) => {
        if (!active) return;
        setItems([]);
        setPagination({ page: 1, limit: 12, totalItems: 0, totalPages: 0 });
        setError((err as Error).message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [
    keywordParam,
    categoryParam,
    colorsKey,
    canopyMaterialsKey,
    frameMaterialsKey,
    minPriceParam,
    maxPriceParam,
    sortParam,
    pageParam,
  ]);

  useEffect(() => {
    if (!filterModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filterModalOpen]);

  const updateParams = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(updates)) {
      if (val) next.set(key, val);
      else next.delete(key);
    }
    if ('colors' in updates) {
      next.delete('color');
    }
    if ('canopyMaterials' in updates) {
      next.delete('canopyMaterial');
    }
    if ('frameMaterials' in updates) {
      next.delete('frameMaterial');
    }
    if (!('page' in updates)) {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ keyword: keywordInput.trim() });
  };

  const openFilterPopup = () => {
    const rawMin = minPriceParam !== '' ? Number(minPriceParam) : 0;
    const rawMax = maxPriceParam !== '' ? Number(maxPriceParam) : priceCeiling;
    const safeMin = Number.isFinite(rawMin)
      ? Math.max(0, Math.min(rawMin, priceCeiling))
      : 0;
    const safeMax = Number.isFinite(rawMax)
      ? Math.max(safeMin, Math.min(rawMax, priceCeiling))
      : priceCeiling;

    setDraftCategory(categoryParam);
    setDraftColors(colorsParam);
    setDraftCanopyMaterials(canopyMaterialsParam);
    setDraftFrameMaterials(frameMaterialsParam);
    setDraftMinPrice(safeMin);
    setDraftMaxPrice(safeMax);
    setFilterModalOpen(true);
  };

  const resetDraftFilters = () => {
    setDraftCategory('');
    setDraftColors([]);
    setDraftCanopyMaterials([]);
    setDraftFrameMaterials([]);
    setDraftMinPrice(0);
    setDraftMaxPrice(priceCeiling);
  };

  const applyPopupFilters = () => {
    updateParams({
      category: draftCategory,
      colors: draftColors.join(','),
      canopyMaterials: draftCanopyMaterials.join(','),
      frameMaterials: draftFrameMaterials.join(','),
      minPrice: draftMinPrice > 0 ? String(draftMinPrice) : '',
      maxPrice: draftMaxPrice < priceCeiling ? String(draftMaxPrice) : '',
    });
    setFilterModalOpen(false);
  };

  const resetFilters = () => {
    setKeywordInput('');
    setSearchParams({});
  };

  const activeCategoryName =
    categories.find((c) => c.slug === categoryParam)?.name || categoryParam;
  const hasPriceFilter = minPriceParam !== '' || maxPriceParam !== '';
  const activePopupFilterCount =
    (categoryParam ? 1 : 0) +
    colorsParam.length +
    canopyMaterialsParam.length +
    frameMaterialsParam.length +
    (hasPriceFilter ? 1 : 0);
  const hasAnyFilter = Boolean(keywordParam) || activePopupFilterCount > 0;

  const minPercent =
    priceCeiling > 0 ? Math.min(100, (draftMinPrice / priceCeiling) * 100) : 0;
  const maxPercent =
    priceCeiling > 0
      ? Math.min(100, (draftMaxPrice / priceCeiling) * 100)
      : 100;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-bold">
          Cửa hàng ô Kasa Shop
        </h1>
        <p className="mt-1 text-sm text-[#5C4750]">
          Tìm kiếm và lọc sản phẩm theo danh mục, màu sắc, chất liệu tán/khung và
          khoảng giá mong muốn
        </p>
      </div>

      {/* Simplified Toolbar: Search + Sort + Filter Trigger */}
      <form
        onSubmit={handleSearchSubmit}
        className="kasa-card mb-5 flex flex-col gap-3 bg-[#FFFDF8] p-4 sm:flex-row sm:items-center"
      >
        <div className="flex flex-1 items-center rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2">
          <button
            type="submit"
            aria-label="Tìm kiếm"
            className="mr-2 shrink-0 text-[#5C4750] hover:text-[#B84A69]"
          >
            <Search className="h-4 w-4" />
          </button>
          <input
            type="search"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="Tìm theo tên hoặc mã ô..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3">
          <select
            value={sortParam}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sắp xếp sản phẩm"
            className="flex-1 rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:border-[#B84A69] focus:outline-none sm:w-48 sm:flex-none"
          >
            <option value="newest">Mới nhất</option>
            <option value="price_asc">Giá: Thấp đến cao</option>
            <option value="price_desc">Giá: Cao đến thấp</option>
          </select>

          <button
            type="button"
            onClick={openFilterPopup}
            aria-label="Mở bộ lọc sản phẩm"
            className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
              activePopupFilterCount > 0
                ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#2D1E24]'
                : 'border-[#F0CFA0] bg-[#FFE8C4] text-[#2D1E24] hover:bg-[#FFDDDD]'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Lọc</span>
            {activePopupFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#B84A69] px-1.5 text-[11px] font-bold text-white">
                {activePopupFilterCount}
              </span>
            )}
          </button>
        </div>
      </form>

      {/* Active Filter Chips */}
      {hasAnyFilter && (
        <div className="mb-6 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-medium text-[#5C4750]">Đang lọc:</span>

          {keywordParam && (
            <button
              type="button"
              onClick={() => {
                setKeywordInput('');
                updateParams({ keyword: '' });
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F0CFA0] bg-[#FFFDF8] px-3 py-1 font-medium text-[#2D1E24] hover:bg-[#FFDDDD]"
            >
              <span>Từ khóa: &ldquo;{keywordParam}&rdquo;</span>
              <X className="h-3.5 w-3.5 text-[#5C4750]" />
            </button>
          )}

          {categoryParam && (
            <button
              type="button"
              onClick={() => updateParams({ category: '' })}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8]/60 px-3 py-1 font-medium text-[#2D1E24] hover:bg-[#FFCED8]"
            >
              <span>Danh mục: {activeCategoryName}</span>
              <X className="h-3.5 w-3.5 text-[#5C4750]" />
            </button>
          )}

          {hasPriceFilter && (
            <button
              type="button"
              onClick={() => updateParams({ minPrice: '', maxPrice: '' })}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8]/60 px-3 py-1 font-medium text-[#2D1E24] hover:bg-[#FFCED8]"
            >
              <span>
                Giá:{' '}
                {minPriceParam !== '' ? formatVND(Number(minPriceParam)) : '0 ₫'}{' '}
                –{' '}
                {maxPriceParam !== ''
                  ? formatVND(Number(maxPriceParam))
                  : formatVND(priceCeiling)}
              </span>
              <X className="h-3.5 w-3.5 text-[#5C4750]" />
            </button>
          )}

          {colorsParam.map((colorCode) => {
            const meta = getProductColorMeta(colorCode);
            return (
              <button
                key={colorCode}
                type="button"
                onClick={() =>
                  updateParams({
                    colors: colorsParam.filter((c) => c !== colorCode).join(','),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8]/60 px-3 py-1 font-medium text-[#2D1E24] hover:bg-[#FFCED8]"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-3 w-3 rounded-full border border-[#2D1E24]/25"
                  style={{ background: meta.swatchBackground }}
                />
                <span>{meta.label}</span>
                <X className="h-3.5 w-3.5 text-[#5C4750]" />
              </button>
            );
          })}

          {canopyMaterialsParam.map((materialCode) => (
            <button
              key={materialCode}
              type="button"
              onClick={() =>
                updateParams({
                  canopyMaterials: canopyMaterialsParam
                    .filter((m) => m !== materialCode)
                    .join(','),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8]/60 px-3 py-1 font-medium text-[#2D1E24] hover:bg-[#FFCED8]"
            >
              <span>Tán: {getCanopyMaterialLabel(materialCode)}</span>
              <X className="h-3.5 w-3.5 text-[#5C4750]" />
            </button>
          ))}

          {frameMaterialsParam.map((materialCode) => (
            <button
              key={materialCode}
              type="button"
              onClick={() =>
                updateParams({
                  frameMaterials: frameMaterialsParam
                    .filter((m) => m !== materialCode)
                    .join(','),
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[#EFA8B8] bg-[#FFCED8]/60 px-3 py-1 font-medium text-[#2D1E24] hover:bg-[#FFCED8]"
            >
              <span>Khung: {getFrameMaterialLabel(materialCode)}</span>
              <X className="h-3.5 w-3.5 text-[#5C4750]" />
            </button>
          ))}

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-[#B84A69] hover:bg-[#FFDDDD]"
          >
            <RotateCcw className="h-3 w-3" />
            Xóa tất cả
          </button>
        </div>
      )}

      {error && (
        <div className="mb-6 rounded-xl border border-rose-300 bg-[#FFDDDD] px-4 py-3 text-sm text-[#2D1E24]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="kasa-card p-12 text-center text-sm text-[#5C4750]">
          Đang tải danh sách sản phẩm...
        </div>
      ) : items.length === 0 ? (
        <div className="kasa-card p-12 text-center">
          <p className="text-base font-medium text-[#2D1E24]">
            {hasAnyFilter
              ? 'Không tìm thấy sản phẩm ô nào phù hợp với bộ lọc.'
              : 'Hiện chưa có sản phẩm nào trong cửa hàng.'}
          </p>
          {hasAnyFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="kasa-btn-primary mt-4 rounded-full px-5 py-2 text-sm"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="mb-4 text-xs text-[#5C4750]">
            Hiển thị {items.length} / {pagination.totalItems} sản phẩm
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() =>
                  updateParams({ page: String(pagination.page - 1) })
                }
                className="kasa-btn-secondary rounded-full px-4 py-1.5 text-sm disabled:opacity-50"
              >
                ← Trước
              </button>
              <span className="px-3 text-sm font-medium">
                Trang {pagination.page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  updateParams({ page: String(pagination.page + 1) })
                }
                className="kasa-btn-secondary rounded-full px-4 py-1.5 text-sm disabled:opacity-50"
              >
                Sau →
              </button>
            </div>
          )}
        </>
      )}

      {/* Filter Popup Modal */}
      {filterModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Bộ lọc sản phẩm"
          onClick={() => setFilterModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2D1E24]/45 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="kasa-card max-h-[90vh] w-full max-w-lg overflow-y-auto bg-[#FFFDF8] p-6"
          >
            <div className="flex items-center justify-between border-b border-[#F3D4DA] pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-5 w-5 text-[#B84A69]" />
                <h2 className="font-serif text-xl font-bold text-[#2D1E24]">
                  Bộ lọc sản phẩm
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setFilterModalOpen(false)}
                aria-label="Đóng bộ lọc"
                className="rounded-full p-1.5 text-[#5C4750] hover:bg-[#FFDDDD] hover:text-[#2D1E24]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-6">
              {/* Dual-range Price Slider */}
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-bold text-[#2D1E24]">
                    Khoảng giá
                  </span>
                  <span className="text-xs font-semibold text-[#B84A69]">
                    {formatVND(draftMinPrice)} – {formatVND(draftMaxPrice)}
                  </span>
                </div>

                <div className="relative flex h-8 items-center">
                  <div className="relative h-1.5 w-full rounded-full bg-[#F3D4DA]">
                    <div
                      className="absolute top-0 h-full rounded-full bg-[#B84A69]"
                      style={{
                        left: `${minPercent}%`,
                        width: `${Math.max(0, maxPercent - minPercent)}%`,
                      }}
                    />
                  </div>
                  <input
                    type="range"
                    aria-label="Giá tối thiểu"
                    min={0}
                    max={priceCeiling}
                    step={PRICE_STEP}
                    value={draftMinPrice}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDraftMinPrice(Math.min(val, draftMaxPrice));
                    }}
                    style={{
                      zIndex: draftMinPrice > priceCeiling * 0.85 ? 4 : 2,
                    }}
                    className="kasa-range-input absolute inset-x-0 top-1/2 w-full -translate-y-1/2"
                  />
                  <input
                    type="range"
                    aria-label="Giá tối đa"
                    min={0}
                    max={priceCeiling}
                    step={PRICE_STEP}
                    value={draftMaxPrice}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDraftMaxPrice(Math.max(val, draftMinPrice));
                    }}
                    style={{ zIndex: 3 }}
                    className="kasa-range-input absolute inset-x-0 top-1/2 w-full -translate-y-1/2"
                  />
                </div>

                <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE]/70 px-3 py-2">
                    <span className="block text-[11px] text-[#5C4750]">
                      Giá tối thiểu
                    </span>
                    <span className="font-bold text-[#2D1E24]">
                      {formatVND(draftMinPrice)}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[#F0CFA0] bg-[#FFF4DE]/70 px-3 py-2 text-right">
                    <span className="block text-[11px] text-[#5C4750]">
                      Giá tối đa
                    </span>
                    <span className="font-bold text-[#2D1E24]">
                      {formatVND(draftMaxPrice)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Multi-select Colors (AND logic) */}
              <div>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="block text-sm font-bold text-[#2D1E24]">
                      Màu sắc
                    </span>
                    <span className="text-[11px] text-[#5C4750]">
                      Khớp đủ tất cả màu đã chọn (AND)
                    </span>
                  </div>
                  {draftColors.length > 0 && (
                    <span className="shrink-0 text-xs font-medium text-[#B84A69]">
                      Đã chọn {draftColors.length} màu
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {PRODUCT_COLOR_OPTIONS.map((opt) => {
                    const selected = draftColors.includes(opt.value);
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setDraftColors((prev) =>
                            toggleArrayItem(prev, opt.value),
                          )
                        }
                        aria-pressed={selected}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[#B84A69] bg-[#FFCED8] font-semibold text-[#2D1E24]'
                            : 'border-[#F0CFA0] bg-[#FFF4DE]/60 text-[#5C4750] hover:bg-[#FFDDDD]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-[#2D1E24]/25"
                          style={{ background: opt.swatchBackground }}
                        />
                        <span>{opt.label}</span>
                        {selected && (
                          <Check className="h-3.5 w-3.5 text-[#B84A69]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-select Canopy Materials (OR logic) */}
              <MaterialFilterGroup
                title="Chất liệu tán"
                hint="Khớp ít nhất 1 chất liệu đã chọn"
                options={CANOPY_MATERIAL_OPTIONS}
                selectedValues={draftCanopyMaterials}
                onToggle={(value) =>
                  setDraftCanopyMaterials((prev) => toggleArrayItem(prev, value))
                }
              />

              {/* Multi-select Frame Materials (OR logic) */}
              <MaterialFilterGroup
                title="Chất liệu khung"
                hint="Khớp ít nhất 1 chất liệu đã chọn"
                options={FRAME_MATERIAL_OPTIONS}
                selectedValues={draftFrameMaterials}
                onToggle={(value) =>
                  setDraftFrameMaterials((prev) => toggleArrayItem(prev, value))
                }
              />

              {/* Category Selection */}
              <div>
                <span className="mb-2.5 block text-sm font-bold text-[#2D1E24]">
                  Danh mục
                </span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setDraftCategory('')}
                    aria-pressed={draftCategory === ''}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      draftCategory === ''
                        ? 'border-[#B84A69] bg-[#FFCED8] font-semibold text-[#2D1E24]'
                        : 'border-[#F0CFA0] bg-[#FFF4DE]/60 text-[#5C4750] hover:bg-[#FFDDDD]'
                    }`}
                  >
                    Tất cả danh mục
                  </button>
                  {categories.map((cat) => {
                    const selected = draftCategory === cat.slug;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setDraftCategory(cat.slug)}
                        aria-pressed={selected}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[#B84A69] bg-[#FFCED8] font-semibold text-[#2D1E24]'
                            : 'border-[#F0CFA0] bg-[#FFF4DE]/60 text-[#5C4750] hover:bg-[#FFDDDD]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="mt-7 flex items-center justify-between gap-3 border-t border-[#F3D4DA] pt-4">
              <button
                type="button"
                onClick={resetDraftFilters}
                className="kasa-btn-secondary inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Đặt lại
              </button>
              <button
                type="button"
                onClick={applyPopupFilters}
                className="kasa-btn-primary rounded-full px-6 py-2 text-sm"
              >
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
