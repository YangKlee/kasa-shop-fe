import type {
  AdminCategory,
  AdminDashboardSummary,
  AdminOrder,
  AdminUser,
  CanopyMaterial,
  CatalogStatus,
  FrameMaterial,
  OrderStatus,
  Pagination,
  PaymentMethod,
  PaymentStatus,
  ProductColor,
  ProductWithCategory,
  UserRole,
  UserStatus,
} from '../types';
import { apiRequest, apiUpload } from './api';

export async function getDashboardSummary(): Promise<AdminDashboardSummary> {
  const res = await apiRequest<AdminDashboardSummary>('/admin/dashboard');
  return res.data;
}

export interface CategoryPayload {
  name: string;
  description: string;
  status: CatalogStatus;
}

export interface ProductImageInput {
  imageUrl: string;
  isThumbnail: boolean;
  sortOrder: number;
}

export interface ProductPayload {
  categoryId: string;
  name: string;
  price: number;
  stock: number;
  description: string;
  colors: ProductColor[];
  canopyMaterial: CanopyMaterial;
  frameMaterial: FrameMaterial;
  dimensions: string;
  weightGrams: number;
  status: CatalogStatus;
  images: ProductImageInput[];
}

export async function uploadProductImage(file: File): Promise<{
  imageUrl: string;
  filename: string;
  size: number;
  mimeType: string;
}> {
  const fd = new FormData();
  fd.append('image', file);
  const res = await apiUpload<{
    imageUrl: string;
    filename: string;
    size: number;
    mimeType: string;
  }>('/admin/uploads/products', fd);
  return res.data;
}

export async function listCategories(params?: {
  keyword?: string;
  status?: 'ALL' | CatalogStatus;
}): Promise<AdminCategory[]> {
  const sp = new URLSearchParams();
  if (params?.keyword?.trim()) sp.set('keyword', params.keyword.trim());
  if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
  const qs = sp.toString();
  const res = await apiRequest<AdminCategory[]>(
    `/admin/categories${qs ? `?${qs}` : ''}`,
  );
  return res.data;
}

export async function createCategory(
  payload: CategoryPayload,
): Promise<AdminCategory> {
  const res = await apiRequest<AdminCategory>('/admin/categories', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateCategory(
  id: string,
  payload: Partial<CategoryPayload>,
): Promise<AdminCategory> {
  const res = await apiRequest<AdminCategory>(
    `/admin/categories/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function deleteCategory(id: string): Promise<{
  message: string;
  mode: 'DELETED' | 'DEACTIVATED';
  category: AdminCategory | null;
}> {
  const res = await apiRequest<{
    mode: 'DELETED' | 'DEACTIVATED';
    category: AdminCategory | null;
  }>(`/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return { message: res.message, ...res.data };
}

export async function listProducts(params?: {
  keyword?: string;
  categoryId?: string;
  color?: ProductColor;
  status?: 'ALL' | CatalogStatus;
  page?: number;
  limit?: number;
}): Promise<{ items: ProductWithCategory[]; pagination: Pagination }> {
  const sp = new URLSearchParams();
  if (params?.keyword?.trim()) sp.set('keyword', params.keyword.trim());
  if (params?.categoryId) sp.set('categoryId', params.categoryId);
  if (params?.color) sp.set('color', params.color);
  if (params?.status && params.status !== 'ALL') sp.set('status', params.status);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const res = await apiRequest<{
    items: ProductWithCategory[];
    pagination: Pagination;
  }>(`/admin/products${qs ? `?${qs}` : ''}`);
  return res.data;
}

export async function createProduct(
  payload: ProductPayload,
): Promise<ProductWithCategory> {
  const res = await apiRequest<ProductWithCategory>('/admin/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateProduct(
  id: string,
  payload: Partial<ProductPayload>,
): Promise<ProductWithCategory> {
  const res = await apiRequest<ProductWithCategory>(
    `/admin/products/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function updateProductStock(
  id: string,
  stock: number,
): Promise<ProductWithCategory> {
  const res = await apiRequest<ProductWithCategory>(
    `/admin/products/${encodeURIComponent(id)}/stock`,
    {
      method: 'PATCH',
      body: JSON.stringify({ stock }),
    },
  );
  return res.data;
}

export async function deleteProduct(id: string): Promise<{
  message: string;
  mode: 'DELETED' | 'DEACTIVATED';
  product: ProductWithCategory | null;
}> {
  const res = await apiRequest<{
    mode: 'DELETED' | 'DEACTIVATED';
    product: ProductWithCategory | null;
  }>(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
  return { message: res.message, ...res.data };
}

export async function listOrders(params?: {
  keyword?: string;
  status?: 'ALL' | OrderStatus;
  paymentStatus?: 'ALL' | PaymentStatus;
  paymentMethod?: 'ALL' | PaymentMethod;
  page?: number;
  limit?: number;
}): Promise<{ items: AdminOrder[]; pagination: Pagination }> {
  const sp = new URLSearchParams();
  if (params?.keyword?.trim()) sp.set('keyword', params.keyword.trim());
  if (params?.status) sp.set('status', params.status);
  if (params?.paymentStatus) sp.set('paymentStatus', params.paymentStatus);
  if (params?.paymentMethod) sp.set('paymentMethod', params.paymentMethod);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const res = await apiRequest<{
    items: AdminOrder[];
    pagination: Pagination;
  }>(`/admin/orders${qs ? `?${qs}` : ''}`);
  return res.data;
}

export async function getOrderDetail(id: string): Promise<AdminOrder> {
  const res = await apiRequest<AdminOrder>(
    `/admin/orders/${encodeURIComponent(id)}`,
  );
  return res.data;
}

export async function updateOrderStatus(
  id: string,
  status: Exclude<OrderStatus, 'PENDING'>,
  cancelReason?: string,
): Promise<AdminOrder> {
  const res = await apiRequest<AdminOrder>(
    `/admin/orders/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status, cancelReason }),
    },
  );
  return res.data;
}

export async function updateOrderPayment(
  id: string,
  status: Extract<PaymentStatus, 'PAID' | 'REFUNDED'>,
): Promise<AdminOrder> {
  const res = await apiRequest<AdminOrder>(
    `/admin/orders/${encodeURIComponent(id)}/payment`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
  return res.data;
}

export async function listUsers(params?: {
  keyword?: string;
  role?: 'ALL' | UserRole;
  status?: 'ALL' | UserStatus;
  page?: number;
  limit?: number;
}): Promise<{ items: AdminUser[]; pagination: Pagination }> {
  const sp = new URLSearchParams();
  if (params?.keyword?.trim()) sp.set('keyword', params.keyword.trim());
  if (params?.role) sp.set('role', params.role);
  if (params?.status) sp.set('status', params.status);
  if (params?.page) sp.set('page', String(params.page));
  if (params?.limit) sp.set('limit', String(params.limit));
  const qs = sp.toString();
  const res = await apiRequest<{
    items: AdminUser[];
    pagination: Pagination;
  }>(`/admin/users${qs ? `?${qs}` : ''}`);
  return res.data;
}

export async function createUser(payload: {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  phone: string;
  role: UserRole;
  defaultAddress?: string | null;
}): Promise<AdminUser> {
  const res = await apiRequest<AdminUser>('/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function updateUserRole(
  id: string,
  role: UserRole,
): Promise<AdminUser> {
  const res = await apiRequest<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}/role`,
    {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    },
  );
  return res.data;
}

export async function updateUserStatus(
  id: string,
  status: UserStatus,
): Promise<AdminUser> {
  const res = await apiRequest<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    },
  );
  return res.data;
}

export async function updateUserProfile(
  id: string,
  payload: {
    fullName: string;
    phone: string;
    defaultAddress?: string | null;
  },
): Promise<AdminUser> {
  const res = await apiRequest<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}

export async function resetUserPassword(
  id: string,
  payload: {
    newPassword: string;
    confirmNewPassword: string;
  },
): Promise<AdminUser> {
  const res = await apiRequest<AdminUser>(
    `/admin/users/${encodeURIComponent(id)}/password`,
    {
      method: 'PATCH',
      body: JSON.stringify(payload),
    },
  );
  return res.data;
}
