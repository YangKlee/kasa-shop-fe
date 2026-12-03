import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CartView, ProductWithCategory } from '../../types';
import {
  API_ORIGIN,
  CANOPY_MATERIAL_OPTIONS,
  formatVND,
  FRAME_MATERIAL_OPTIONS,
  getCanopyMaterialLabel,
  getFrameMaterialLabel,
  getProductColorMeta,
  getProductThumbnail,
  NO_IMAGE_PLACEHOLDER,
  PRODUCT_COLOR_OPTIONS,
  resolveMediaUrl,
} from '../../utils/format';
import {
  ApiError,
  apiRequest,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '../api';
import * as adminService from '../adminService';
import * as cartService from '../cartService';
import * as catalogService from '../catalogService';
import { calculateTotals } from '../orderService';

function makeMockProduct(
  overrides: Partial<ProductWithCategory> = {},
): ProductWithCategory {
  return {
    id: 'prod-1',
    categoryId: 'cat-1',
    skuCode: 'KS-TEST-01',
    name: 'Ô Gấp Gọn Thử Nghiệm',
    slug: 'o-gap-gon-thu-nghiem',
    price: 250_000,
    stock: 4,
    description: 'Ô thử nghiệm',
    colors: ['PINK'],
    canopyMaterial: 'PONGEE',
    frameMaterial: 'ALUMINUM_ALLOY',
    dimensions: '98cm',
    weightGrams: 300,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    images: [
      {
        id: 'img-1',
        imageUrl: '/uploads/products/test-umbrella.png',
        isThumbnail: true,
        sortOrder: 0,
      },
    ],
    category: {
      id: 'cat-1',
      code: 'CAT-01',
      name: 'Ô gấp gọn',
      slug: 'o-gap-gon',
      status: 'ACTIVE',
    },
    ...overrides,
  };
}

describe('Kasa Shop Frontend Services & Utilities (No Mock Data)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearStoredTokens();
    vi.restoreAllMocks();
  });

  it('contains zero static mock JSON seed files in src/data', () => {
    const seedFiles = import.meta.glob('/src/data/*.json');
    expect(Object.keys(seedFiles)).toHaveLength(0);
  });

  it('formats VND currency and resolves uploaded, external, and no-image fallback media URLs', () => {
    expect(formatVND(350_000)).toBe('350.000 ₫');
    expect(NO_IMAGE_PLACEHOLDER).toBe('/images/products/no-image.svg');
    expect(resolveMediaUrl('')).toBe('/images/products/no-image.svg');
    expect(resolveMediaUrl(null)).toBe('/images/products/no-image.svg');
    expect(getProductThumbnail([])).toBe('/images/products/no-image.svg');
    expect(resolveMediaUrl('/uploads/products/abc.jpg')).toBe(
      `${API_ORIGIN}/uploads/products/abc.jpg`,
    );
    expect(resolveMediaUrl('https://cdn.example.com/p.png')).toBe(
      'https://cdn.example.com/p.png',
    );

    const thumb = getProductThumbnail([
      {
        id: 'i2',
        imageUrl: 'https://cdn.example.com/detail.png',
        isThumbnail: false,
        sortOrder: 1,
      },
      {
        id: 'i1',
        imageUrl: '/uploads/products/main.webp',
        isThumbnail: true,
        sortOrder: 2,
      },
    ]);
    expect(thumb).toBe(`${API_ORIGIN}/uploads/products/main.webp`);
  });

  it('computes BR-001 shipping fees correctly (30k under 500k, freeship >= 500k)', () => {
    expect(calculateTotals(0)).toEqual({
      subtotalAmount: 0,
      shippingFee: 0,
      totalAmount: 0,
    });
    expect(calculateTotals(250_000)).toEqual({
      subtotalAmount: 250_000,
      shippingFee: 30_000,
      totalAmount: 280_000,
    });
    expect(calculateTotals(500_000)).toEqual({
      subtotalAmount: 500_000,
      shippingFee: 0,
      totalAmount: 500_000,
    });
  });

  it('manages Guest cart in localStorage with stock validation and merges into server cart after login', async () => {
    const prod = makeMockProduct({ stock: 3, price: 200_000 });

    const cart1 = await cartService.addItem(false, prod, 2);
    expect(cart1.totalQuantity).toBe(2);
    expect(cart1.subtotal).toBe(400_000);
    expect(cart1.shippingFeePreview).toBe(30_000);

    await expect(cartService.addItem(false, prod, 2)).rejects.toThrow(
      /vượt quá tồn kho/,
    );

    const updated = await cartService.updateItemQuantity(false, prod.id, 3);
    expect(updated.subtotal).toBe(600_000);
    expect(updated.shippingFeePreview).toBe(0);

    const inactiveProd = makeMockProduct({
      id: 'prod-2',
      status: 'INACTIVE',
    });
    await expect(cartService.addItem(false, inactiveProd, 1)).rejects.toThrow(
      /ngừng kinh doanh/,
    );

    const serverCart: CartView = {
      items: [],
      subtotal: 600_000,
      shippingFeePreview: 0,
      freeShippingThreshold: 500_000,
      totalPreview: 600_000,
      totalQuantity: 3,
      hasIssues: false,
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          message: 'OK',
          data: { cart: serverCart, warnings: [] },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);
    setStoredTokens('access-1', 'refresh-1');

    const merged = await cartService.mergeGuestCart();
    expect(merged.cart.totalQuantity).toBe(3);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(cartService.readGuestCartItems()).toEqual([]);
  });

  it('refreshes access token on 401 once and retries request, or throws ApiError on failure', async () => {
    setStoredTokens('expired-access', 'valid-refresh');

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: false, message: 'Token hết hạn' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            message: 'Refreshed',
            data: {
              accessToken: 'fresh-access',
              refreshToken: 'fresh-refresh',
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            message: 'Success',
            data: { ok: true },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const res = await apiRequest<{ ok: boolean }>('/users/me', { auth: true });
    expect(res.data.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(getStoredTokens()).toEqual({
      accessToken: 'fresh-access',
      refreshToken: 'fresh-refresh',
    });

    // Error propagation check
    fetchMock.mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: false,
          message: 'Không có quyền truy cập.',
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    await expect(
      apiRequest('/admin/categories', { auth: true }),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it('calls admin user profile update and password reset endpoints correctly', async () => {
    setStoredTokens('admin-access', 'admin-refresh');

    const updatedUser = {
      id: 'user-2',
      email: 'cust@kasashop.vn',
      fullName: 'Nguyễn Văn B',
      phone: '0988111222',
      defaultAddress: 'Quy Nhơn',
      role: 'CUSTOMER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'OK', data: updatedUser }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'OK', data: updatedUser }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const profileRes = await adminService.updateUserProfile('user-2', {
      fullName: 'Nguyễn Văn B',
      phone: '0988111222',
      defaultAddress: 'Quy Nhơn',
    });
    expect(profileRes.fullName).toBe('Nguyễn Văn B');

    const resetRes = await adminService.resetUserPassword('user-2', {
      newPassword: 'NewPassword1',
      confirmNewPassword: 'NewPassword1',
    });
    expect(resetRes.id).toBe('user-2');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/admin\/users\/user-2$/);
    expect(fetchMock.mock.calls[0][1]?.method).toBe('PATCH');
    expect(String(fetchMock.mock.calls[1][0])).toMatch(
      /\/admin\/users\/user-2\/password$/,
    );
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
  });

  it('calls admin dashboard summary endpoint and sends confirmPassword when creating users', async () => {
    setStoredTokens('admin-access', 'admin-refresh');

    const mockDashboard = {
      revenue: 500_000,
      orders: {
        total: 4,
        pending: 1,
        confirmed: 1,
        shipping: 0,
        completed: 1,
        cancelled: 1,
      },
      products: {
        total: 3,
        active: 2,
        inactive: 1,
        lowStockCount: 1,
        lowStockThreshold: 5,
      },
      categories: { total: 2, active: 1 },
      users: { total: 3, active: 2, locked: 1, admins: 1, customers: 2 },
      recentOrders: [],
      lowStockProducts: [],
    };

    const createdUser = {
      id: 'user-3',
      email: 'new.user@kasashop.vn',
      fullName: 'Nguyễn Văn C',
      phone: '0912345678',
      defaultAddress: null,
      role: 'CUSTOMER',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'OK', data: mockDashboard }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'Created', data: createdUser }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const dashRes = await adminService.getDashboardSummary();
    expect(dashRes.revenue).toBe(500_000);
    expect(dashRes.products.lowStockThreshold).toBe(5);

    const createRes = await adminService.createUser({
      email: 'new.user@kasashop.vn',
      password: 'Password1',
      confirmPassword: 'Password1',
      fullName: 'Nguyễn Văn C',
      phone: '0912345678',
      role: 'CUSTOMER',
      defaultAddress: null,
    });
    expect(createRes.id).toBe('user-3');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/admin\/dashboard$/);
    expect(String(fetchMock.mock.calls[1][0])).toMatch(/\/admin\/users$/);
    expect(fetchMock.mock.calls[1][1]?.method).toBe('POST');
    const sentBody = JSON.parse(String(fetchMock.mock.calls[1][1]?.body));
    expect(sentBody.confirmPassword).toBe('Password1');
  });

  it('omits code, skuCode, and slug when creating or updating categories and products', async () => {
    setStoredTokens('admin-access', 'admin-refresh');

    const generatedCat = {
      id: 'cat-guid-1',
      code: '550E8400-E29B-41D4-A716-446655440000',
      name: 'Ô Gấp Gọn',
      slug: 'o-gap-gon',
      description: 'Danh mục ô gấp gọn',
      status: 'ACTIVE' as const,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      _count: { products: 0 },
    };

    const updatedCat = {
      ...generatedCat,
      name: 'Ô Gấp Gọn Cao Cấp',
      slug: 'o-gap-gon-cao-cap',
    };

    const generatedProd = makeMockProduct({
      id: 'prod-guid-1',
      skuCode: '6BA7B810-9DAD-41D1-80B4-00C04FD430C8',
      name: 'Ô Hoa Anh Đào',
      slug: 'o-hoa-anh-dao',
      colors: ['PINK', 'WHITE'],
      canopyMaterial: 'PONGEE_UV',
      frameMaterial: 'CARBON_FIBER',
    });

    const updatedProd = {
      ...generatedProd,
      price: 320_000,
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'Created', data: generatedCat }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'Updated', data: updatedCat }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'Created', data: generatedProd }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, message: 'Updated', data: updatedProd }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
    vi.stubGlobal('fetch', fetchMock);

    const createdCategory = await adminService.createCategory({
      name: 'Ô Gấp Gọn',
      description: 'Danh mục ô gấp gọn',
      status: 'ACTIVE',
    });
    expect(createdCategory.code).toBe('550E8400-E29B-41D4-A716-446655440000');
    expect(createdCategory.slug).toBe('o-gap-gon');

    const patchedCategory = await adminService.updateCategory('cat-guid-1', {
      name: 'Ô Gấp Gọn Cao Cấp',
      description: 'Danh mục ô gấp gọn',
      status: 'ACTIVE',
    });
    expect(patchedCategory.slug).toBe('o-gap-gon-cao-cap');

    const createdProduct = await adminService.createProduct({
      categoryId: 'cat-guid-1',
      name: 'Ô Hoa Anh Đào',
      price: 250_000,
      stock: 4,
      description: 'Ô thử nghiệm',
      colors: ['PINK', 'WHITE'],
      canopyMaterial: 'PONGEE_UV',
      frameMaterial: 'CARBON_FIBER',
      dimensions: '98cm',
      weightGrams: 300,
      status: 'ACTIVE',
      images: [],
    });
    expect(createdProduct.skuCode).toBe('6BA7B810-9DAD-41D1-80B4-00C04FD430C8');
    expect(createdProduct.slug).toBe('o-hoa-anh-dao');

    const sentCreateProductBody = JSON.parse(String(fetchMock.mock.calls[2][1]?.body));
    expect(sentCreateProductBody.colors).toEqual(['PINK', 'WHITE']);
    expect(sentCreateProductBody.canopyMaterial).toBe('PONGEE_UV');
    expect(sentCreateProductBody.frameMaterial).toBe('CARBON_FIBER');

    const patchedProduct = await adminService.updateProduct('prod-guid-1', {
      price: 320_000,
    });
    expect(patchedProduct.price).toBe(320_000);

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/admin\/categories$/);
    expect(fetchMock.mock.calls[0][1]?.method).toBe('POST');
    expect(String(fetchMock.mock.calls[1][0])).toMatch(
      /\/admin\/categories\/cat-guid-1$/,
    );
    expect(fetchMock.mock.calls[1][1]?.method).toBe('PATCH');
    expect(String(fetchMock.mock.calls[2][0])).toMatch(/\/admin\/products$/);
    expect(fetchMock.mock.calls[2][1]?.method).toBe('POST');
    expect(String(fetchMock.mock.calls[3][0])).toMatch(
      /\/admin\/products\/prod-guid-1$/,
    );
    expect(fetchMock.mock.calls[3][1]?.method).toBe('PATCH');

    for (const call of fetchMock.mock.calls) {
      const body = JSON.parse(String(call[1]?.body));
      expect(body).not.toHaveProperty('code');
      expect(body).not.toHaveProperty('skuCode');
      expect(body).not.toHaveProperty('slug');
    }
  });

  it('provides ProductColor, CanopyMaterial, and FrameMaterial metadata and serializes catalog filters cleanly', async () => {
    expect(PRODUCT_COLOR_OPTIONS).toHaveLength(14);
    expect(getProductColorMeta('PINK')).toEqual({
      label: 'Hồng',
      swatchBackground: '#F49BB4',
    });
    expect(getProductColorMeta(undefined).label).toBe('Chưa rõ');

    expect(CANOPY_MATERIAL_OPTIONS).toHaveLength(8);
    expect(getCanopyMaterialLabel('PONGEE_UV')).toBe(
      'Vải Pongee phủ chống UV (UPF 50+)',
    );
    expect(getCanopyMaterialLabel(undefined)).toBe('Chưa rõ');

    expect(FRAME_MATERIAL_OPTIONS).toHaveLength(8);
    expect(getFrameMaterialLabel('CARBON_FIBER')).toBe('Sợi Carbon');
    expect(getFrameMaterialLabel(undefined)).toBe('Chưa rõ');

    const mockResult = {
      items: [makeMockProduct({ colors: ['BLACK', 'PINK'] })],
      pagination: { page: 1, limit: 12, totalItems: 1, totalPages: 1 },
      priceRange: { min: 0, max: 1_200_000 },
    };

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({ success: true, message: 'OK', data: mockResult }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await catalogService.queryProducts({
      categorySlug: 'o-gap-gon',
      colors: ['BLACK', 'PINK'],
      canopyMaterials: ['PONGEE_UV', 'VINYL_BLACK'],
      frameMaterials: ['CARBON_FIBER', 'WOOD'],
      minPrice: 100_000,
      maxPrice: 500_000,
      sort: 'price_asc',
    });

    expect(res.priceRange).toEqual({ min: 0, max: 1_200_000 });
    expect(res.items).toHaveLength(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const requestedUrl = new URL(String(fetchMock.mock.calls[0][0]));
    expect(requestedUrl.pathname).toMatch(/\/products$/);
    expect(requestedUrl.searchParams.get('category')).toBe('o-gap-gon');
    expect(requestedUrl.searchParams.get('colors')).toBe('BLACK,PINK');
    expect(requestedUrl.searchParams.get('canopyMaterials')).toBe(
      'PONGEE_UV,VINYL_BLACK',
    );
    expect(requestedUrl.searchParams.get('frameMaterials')).toBe(
      'CARBON_FIBER,WOOD',
    );
    expect(requestedUrl.searchParams.get('minPrice')).toBe('100000');
    expect(requestedUrl.searchParams.get('maxPrice')).toBe('500000');
    expect(requestedUrl.searchParams.get('sort')).toBe('price_asc');
  });
});
