import {
  ServiceError,
  type Category,
  type CategoryWithCount,
  type Pagination,
  type Product,
  type ProductWithCategory,
} from '../types';
import { readCollection, STORAGE_KEYS } from './storage';

export interface ProductQueryInput {
  keyword?: string;
  categorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}

function attachCategory(
  product: Product,
  catMap: Map<string, Category>,
): ProductWithCategory | null {
  const category = catMap.get(product.categoryId);
  if (!category || category.status !== 'ACTIVE' || product.status !== 'ACTIVE') {
    return null;
  }
  return {
    ...product,
    images: [...product.images].sort((a, b) => {
      if (a.isThumbnail !== b.isThumbnail) return a.isThumbnail ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    }),
    category: {
      id: category.id,
      code: category.code,
      name: category.name,
      slug: category.slug,
    },
  };
}

export function getActiveCategories(): CategoryWithCount[] {
  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);
  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);

  return categories
    .filter((c) => c.status === 'ACTIVE')
    .map((c) => ({
      ...c,
      activeProductCount: products.filter(
        (p) => p.categoryId === c.id && p.status === 'ACTIVE',
      ).length,
    }));
}

export function queryProducts(input: ProductQueryInput = {}): {
  items: ProductWithCategory[];
  pagination: Pagination;
} {
  const {
    keyword,
    categorySlug,
    minPrice,
    maxPrice,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = input;

  if (minPrice !== undefined && minPrice < 0) {
    throw new ServiceError('Giá tối thiểu không được âm.', 'minPrice');
  }
  if (maxPrice !== undefined && maxPrice < 0) {
    throw new ServiceError('Giá tối đa không được âm.', 'maxPrice');
  }
  if (
    minPrice !== undefined &&
    maxPrice !== undefined &&
    minPrice > maxPrice
  ) {
    throw new ServiceError(
      'Giá tối thiểu không được lớn hơn giá tối đa.',
      'minPrice',
    );
  }

  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);
  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  let list = products
    .map((p) => attachCategory(p, catMap))
    .filter((p): p is ProductWithCategory => p !== null);

  if (categorySlug?.trim()) {
    const slug = categorySlug.trim();
    list = list.filter((p) => p.category.slug === slug);
  }

  if (keyword?.trim()) {
    const q = keyword.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.skuCode.toLowerCase().includes(q),
    );
  }

  if (minPrice !== undefined) {
    list = list.filter((p) => p.price >= minPrice);
  }

  if (maxPrice !== undefined) {
    list = list.filter((p) => p.price <= maxPrice);
  }

  if (sort === 'price_asc') {
    list.sort((a, b) => a.price - b.price || a.id.localeCompare(b.id));
  } else if (sort === 'price_desc') {
    list.sort((a, b) => b.price - a.price || b.id.localeCompare(a.id));
  } else {
    list.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
        b.id.localeCompare(a.id),
    );
  }

  const safeLimit = Math.max(1, Math.min(48, limit));
  const safePage = Math.max(1, page);
  const totalItems = list.length;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / safeLimit);
  const start = (safePage - 1) * safeLimit;
  const items = list.slice(start, start + safeLimit);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      totalItems,
      totalPages,
    },
  };
}

export function getProductBySlug(slug: string): {
  product: ProductWithCategory;
  relatedProducts: ProductWithCategory[];
} {
  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);
  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const found = products.find((p) => p.slug === slug.trim());
  const hydrated = found ? attachCategory(found, catMap) : null;

  if (!hydrated) {
    throw new ServiceError('Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.');
  }

  const relatedProducts = products
    .filter((p) => p.categoryId === hydrated.categoryId && p.id !== hydrated.id)
    .map((p) => attachCategory(p, catMap))
    .filter((p): p is ProductWithCategory => p !== null)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
    .slice(0, 4);

  return { product: hydrated, relatedProducts };
}
