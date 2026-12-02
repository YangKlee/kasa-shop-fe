import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, RotateCcw } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import {
  getActiveCategories,
  queryProducts,
} from '../services/catalogService';
import type {
  CategoryWithCount,
  Pagination,
  ProductWithCategory,
} from '../types';

export function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const keywordParam = searchParams.get('keyword') ?? '';
  const categoryParam = searchParams.get('category') ?? '';
  const minPriceParam = searchParams.get('minPrice') ?? '';
  const maxPriceParam = searchParams.get('maxPrice') ?? '';
  const sortParam =
    (searchParams.get('sort') as 'newest' | 'price_asc' | 'price_desc') ||
    'newest';
  const pageParam = Math.max(1, Number(searchParams.get('page') ?? '1') || 1);

  const [keywordInput, setKeywordInput] = useState(keywordParam);
  const [minPriceInput, setMinPriceInput] = useState(minPriceParam);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPriceParam);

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
    setMinPriceInput(minPriceParam);
    setMaxPriceInput(maxPriceParam);
  }, [keywordParam, minPriceParam, maxPriceParam]);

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
    minPriceParam,
    maxPriceParam,
    sortParam,
    pageParam,
  ]);

  const updateParams = (updates: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, val] of Object.entries(updates)) {
      if (val) next.set(key, val);
      else next.delete(key);
    }
    if (!('page' in updates)) {
      next.set('page', '1');
    }
    setSearchParams(next);
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({
      keyword: keywordInput.trim(),
      minPrice: minPriceInput.trim(),
      maxPrice: maxPriceInput.trim(),
    });
  };

  const resetFilters = () => {
    setKeywordInput('');
    setMinPriceInput('');
    setMaxPriceInput('');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-serif text-3xl font-bold">
          Cửa hàng ô Kasa Shop
        </h1>
        <p className="mt-1 text-sm text-[#5C4750]">
          Tìm kiếm và lọc sản phẩm theo danh mục, khoảng giá và mức giá mong
          muốn
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => updateParams({ category: '' })}
          className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
            !categoryParam
              ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#2D1E24]'
              : 'border-[#F0CFA0] bg-[#FFFDF8] text-[#5C4750] hover:bg-[#FFDDDD]'
          }`}
        >
          Tất cả danh mục
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => updateParams({ category: cat.slug })}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              categoryParam === cat.slug
                ? 'border-[#EFA8B8] bg-[#FFCED8] text-[#2D1E24]'
                : 'border-[#F0CFA0] bg-[#FFFDF8] text-[#5C4750] hover:bg-[#FFDDDD]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search, Price Range & Sort Bar */}
      <form
        onSubmit={handleFilterSubmit}
        className="kasa-card mb-8 grid gap-3 bg-[#FFFDF8] p-4 sm:grid-cols-2 lg:grid-cols-12"
      >
        <div className="flex items-center rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 lg:col-span-4">
          <Search className="mr-2 h-4 w-4 shrink-0 text-[#5C4750]" />
          <input
            type="search"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="Tìm theo tên hoặc mã ô..."
            className="w-full bg-transparent text-sm focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <input
            type="number"
            min={0}
            step={10000}
            value={minPriceInput}
            onChange={(e) => setMinPriceInput(e.target.value)}
            placeholder="Giá từ (VND)"
            className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:border-[#B84A69] focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <input
            type="number"
            min={0}
            step={10000}
            value={maxPriceInput}
            onChange={(e) => setMaxPriceInput(e.target.value)}
            placeholder="Đến giá (VND)"
            className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:border-[#B84A69] focus:outline-none"
          />
        </div>

        <div className="lg:col-span-2">
          <select
            value={sortParam}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Sắp xếp sản phẩm"
            className="w-full rounded-xl border border-[#F0CFA0] bg-[#FFF4DE] px-3 py-2 text-sm focus:border-[#B84A69] focus:outline-none"
          >
            <option value="newest">Mới nhất</option>
            <option value="price_asc">Giá: Thấp đến cao</option>
            <option value="price_desc">Giá: Cao đến thấp</option>
          </select>
        </div>

        <div className="flex gap-2 lg:col-span-2">
          <button
            type="submit"
            className="kasa-btn-primary inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm"
          >
            <SlidersHorizontal className="h-4 w-4" />
            Lọc
          </button>
          <button
            type="button"
            onClick={resetFilters}
            title="Xóa bộ lọc"
            className="kasa-btn-secondary inline-flex items-center justify-center rounded-xl px-3 py-2 text-sm"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </form>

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
            {keywordParam || categoryParam || minPriceParam || maxPriceParam
              ? 'Không tìm thấy sản phẩm ô nào phù hợp với bộ lọc.'
              : 'Hiện chưa có sản phẩm nào trong cửa hàng.'}
          </p>
          {(keywordParam || categoryParam || minPriceParam || maxPriceParam) && (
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
    </div>
  );
}
