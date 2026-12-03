import type {
  CanopyMaterial,
  CategoryWithCount,
  FrameMaterial,
  Pagination,
  ProductColor,
  ProductWithCategory,
} from '../types';
import { apiRequest } from './api';

export interface ProductQueryParams {
  keyword?: string;
  categorySlug?: string;
  colors?: ProductColor[];
  canopyMaterials?: CanopyMaterial[];
  frameMaterials?: FrameMaterial[];
  minPrice?: number;
  maxPrice?: number;
  sort?: 'newest' | 'price_asc' | 'price_desc';
  page?: number;
  limit?: number;
}

export interface ProductQueryResult {
  items: ProductWithCategory[];
  pagination: Pagination;
  priceRange: {
    min: number;
    max: number;
  };
}

export interface ProductDetailResult {
  product: ProductWithCategory;
  relatedProducts: ProductWithCategory[];
}

export async function getActiveCategories(): Promise<CategoryWithCount[]> {
  const res = await apiRequest<CategoryWithCount[]>('/categories', {
    auth: false,
  });
  return res.data;
}

export async function queryProducts(
  params: ProductQueryParams = {},
): Promise<ProductQueryResult> {
  const sp = new URLSearchParams();
  if (params.keyword?.trim()) sp.set('keyword', params.keyword.trim());
  if (params.categorySlug?.trim()) sp.set('category', params.categorySlug.trim());
  if (params.colors && params.colors.length > 0) {
    sp.set('colors', params.colors.join(','));
  }
  if (params.canopyMaterials && params.canopyMaterials.length > 0) {
    sp.set('canopyMaterials', params.canopyMaterials.join(','));
  }
  if (params.frameMaterials && params.frameMaterials.length > 0) {
    sp.set('frameMaterials', params.frameMaterials.join(','));
  }
  if (params.minPrice !== undefined && !Number.isNaN(params.minPrice)) {
    sp.set('minPrice', String(params.minPrice));
  }
  if (params.maxPrice !== undefined && !Number.isNaN(params.maxPrice)) {
    sp.set('maxPrice', String(params.maxPrice));
  }
  if (params.sort) sp.set('sort', params.sort);
  if (params.page) sp.set('page', String(params.page));
  if (params.limit) sp.set('limit', String(params.limit));

  const qs = sp.toString();
  const res = await apiRequest<ProductQueryResult>(
    `/products${qs ? `?${qs}` : ''}`,
    { auth: false },
  );
  return res.data;
}

export async function getProductBySlug(
  slug: string,
): Promise<ProductDetailResult> {
  const res = await apiRequest<ProductDetailResult>(
    `/products/${encodeURIComponent(slug)}`,
    { auth: false },
  );
  return res.data;
}
