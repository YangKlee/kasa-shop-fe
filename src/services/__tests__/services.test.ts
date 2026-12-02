import { beforeEach, describe, expect, it } from 'vitest';
import * as authService from '../authService';
import * as cartService from '../cartService';
import * as catalogService from '../catalogService';
import * as orderService from '../orderService';
import * as storage from '../storage';
import type { Category, Order, Product } from '../../types';

describe('Kasa Shop Frontend Services (localStorage)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    storage.ensureSeeded();
  });

  describe('1. Storage Auto-Seeding, Corruption Recovery & Reset Demo Data', () => {
    it('hydrates 4 categories, 16 products, 1 demo user, and 3 demo orders on first load', () => {
      const cats = storage.readCollection<Category[]>(
        storage.STORAGE_KEYS.categories,
        [],
      );
      const prods = storage.readCollection<Product[]>(
        storage.STORAGE_KEYS.products,
        [],
      );
      const orders = storage.readCollection<Order[]>(
        storage.STORAGE_KEYS.orders,
        [],
      );

      expect(cats).toHaveLength(4);
      expect(prods).toHaveLength(16);
      expect(orders).toHaveLength(3);
      expect(
        window.localStorage.getItem(storage.STORAGE_KEYS.schemaVersion),
      ).toBe(storage.SCHEMA_VERSION);
    });

    it('recovers automatically from corrupted JSON and resets cleanly on resetDemoData()', () => {
      window.localStorage.setItem(storage.STORAGE_KEYS.products, '{broken-json');
      const recovered = catalogService.queryProducts({ limit: 20 });
      expect(recovered.items).toHaveLength(16);

      // Mutate stock, create new user, add cart item, then reset
      const demoUser = authService.login('customer@kasashop.vn', 'Customer123!');
      cartService.addItem(demoUser.id, 'prod-001', 2);
      orderService.createOrder(demoUser.id, {
        recipientName: 'Nguyễn Minh Anh',
        recipientPhone: '0912345678',
        shippingAddress: '128 Nguyễn Trãi, Hà Nội',
        paymentMethod: 'COD',
      });

      const afterOrderProd = catalogService.getProductBySlug(
        'o-gap-3-tu-dong-kasa-compact',
      ).product;
      expect(afterOrderProd.stock).toBe(33);

      storage.resetDemoData();

      expect(authService.getCurrentUser()).toBeNull();
      const restoredProd = catalogService.getProductBySlug(
        'o-gap-3-tu-dong-kasa-compact',
      ).product;
      expect(restoredProd.stock).toBe(35);
      expect(
        storage.readCollection<Order[]>(storage.STORAGE_KEYS.orders, []),
      ).toHaveLength(3);
    });
  });

  describe('2. Catalog Service (Search, Filter, Sort, Pagination & 1-SKU Detail)', () => {
    it('lists 4 active categories and filters/sorts/paginates 16 products accurately', () => {
      const categories = catalogService.getActiveCategories();
      expect(categories).toHaveLength(4);
      expect(categories.every((c) => c.activeProductCount === 4)).toBe(true);

      const searchBySku = catalogService.queryProducts({ keyword: 'KASA-014' });
      expect(searchBySku.items).toHaveLength(1);
      expect(searchBySku.items[0].name).toContain('Sakura');

      const sortedAsc = catalogService.queryProducts({
        categorySlug: 'o-gap-gon',
        sort: 'price_asc',
      });
      expect(sortedAsc.items.map((p) => p.price)).toEqual([
        245000, 290000, 360000, 520000,
      ]);

      const page2 = catalogService.queryProducts({ page: 2, limit: 12 });
      expect(page2.items).toHaveLength(4);
      expect(page2.pagination.totalPages).toBe(2);

      expect(() =>
        catalogService.queryProducts({ minPrice: 500000, maxPrice: 200000 }),
      ).toThrow(/Giá tối thiểu/);
    });

    it('returns product detail with related products and hides inactive items', () => {
      const detail = catalogService.getProductBySlug(
        'o-gap-3-tu-dong-kasa-compact',
      );
      expect(detail.product.skuCode).toBe('KASA-001');
      expect(detail.product.images).toHaveLength(3);
      expect(detail.relatedProducts).toHaveLength(3);

      // Mark prod-002 INACTIVE -> excluded from listings and detail
      const prods = storage.readCollection<Product[]>(
        storage.STORAGE_KEYS.products,
        [],
      );
      const updated = prods.map((p) =>
        p.id === 'prod-002' ? { ...p, status: 'INACTIVE' as const } : p,
      );
      storage.writeCollection(storage.STORAGE_KEYS.products, updated);

      expect(catalogService.queryProducts({ limit: 20 }).items).toHaveLength(15);
      expect(() =>
        catalogService.getProductBySlug('o-sieu-nhe-kasa-feather-pocket'),
      ).toThrow();
    });
  });

  describe('3. Auth Service (Demo Login, Registration, Profile & Change Password)', () => {
    it('logs in demo customer, updates profile, and changes password cleanly', () => {
      expect(() =>
        authService.login('customer@kasashop.vn', 'WrongPass1'),
      ).toThrow('Email hoặc mật khẩu không chính xác.');

      const user = authService.login('customer@kasashop.vn', 'Customer123!');
      expect(user.email).toBe('customer@kasashop.vn');
      expect(authService.getCurrentUser()?.id).toBe(user.id);

      const updated = authService.updateProfile(user.id, {
        fullName: 'Nguyễn Minh Anh Mới',
        phone: '0988777666',
        defaultAddress: '99 Xuân Thủy, Cầu Giấy, Hà Nội',
      });
      expect(updated.defaultAddress).toBe('99 Xuân Thủy, Cầu Giấy, Hà Nội');

      authService.changePassword(user.id, {
        currentPassword: 'Customer123!',
        newPassword: 'NewPassword456',
        confirmNewPassword: 'NewPassword456',
      });
      authService.logout();
      expect(authService.getCurrentUser()).toBeNull();

      expect(() =>
        authService.login('customer@kasashop.vn', 'Customer123!'),
      ).toThrow();
      const relogin = authService.login(
        'customer@kasashop.vn',
        'NewPassword456',
      );
      expect(relogin.fullName).toBe('Nguyễn Minh Anh Mới');
    });

    it('validates registration uniqueness and password rules', () => {
      expect(() =>
        authService.register({
          email: 'CUSTOMER@kasashop.vn',
          password: 'Password123',
          confirmPassword: 'Password123',
          fullName: 'Người Dùng Mới',
          phone: '0911222333',
        }),
      ).toThrow('Email này đã được đăng ký.');

      expect(() =>
        authService.register({
          email: 'valid@kasashop.vn',
          password: 'short',
          confirmPassword: 'short',
          fullName: 'Người Dùng Mới',
          phone: '0911222333',
        }),
      ).toThrow();

      const created = authService.register({
        email: 'valid@kasashop.vn',
        password: 'Password123',
        confirmPassword: 'Password123',
        fullName: 'Trần Thu Hà',
        phone: '0911222333',
      });
      expect(created.email).toBe('valid@kasashop.vn');
      expect(authService.getCurrentUser()?.id).toBe(created.id);
    });
  });

  describe('4. Cart Service & Guest Cart Merge', () => {
    it('prevents exceeding stock and merges guest cart into customer cart with warnings', () => {
      // Set prod-007 stock to 3, prod-008 stock to 0
      const prods = storage.readCollection<Product[]>(
        storage.STORAGE_KEYS.products,
        [],
      );
      storage.writeCollection(
        storage.STORAGE_KEYS.products,
        prods.map((p) =>
          p.id === 'prod-007'
            ? { ...p, stock: 3 }
            : p.id === 'prod-008'
              ? { ...p, stock: 0 }
              : p,
        ),
      );

      const user = authService.login('customer@kasashop.vn', 'Customer123!');
      cartService.addItem(user.id, 'prod-007', 2);
      expect(() => cartService.addItem(user.id, 'prod-007', 2)).toThrow(
        /vượt quá tồn kho/,
      );
      authService.logout();

      // Guest adds 2 of prod-007 (combined 2+2=4 > stock 3 -> clamped to 3)
      cartService.addItem(null, 'prod-007', 2);
      // Force an out-of-stock item in guest cart to verify skip warning
      const rawGuest = storage.readCollection(storage.STORAGE_KEYS.guestCart, []);
      storage.writeCollection(storage.STORAGE_KEYS.guestCart, [
        ...rawGuest,
        {
          productId: 'prod-008',
          quantity: 1,
          addedAt: new Date().toISOString(),
        },
      ]);

      const relogged = authService.login('customer@kasashop.vn', 'Customer123!');
      const merged = cartService.mergeGuestCart(relogged.id);

      expect(merged.warnings.length).toBeGreaterThanOrEqual(2);
      expect(merged.cart.items).toHaveLength(1);
      expect(merged.cart.items[0].quantity).toBe(3);
      expect(
        storage.readCollection(storage.STORAGE_KEYS.guestCart, []),
      ).toHaveLength(0);
    });
  });

  describe('5. Order Service (BR-001..BR-006: Shipping, Stock, Transfer Confirm & Cancel)', () => {
    it('applies 30k shipping below 500k and freeship at >= 500k', () => {
      expect(orderService.calculateTotals(245000)).toEqual({
        subtotalAmount: 245000,
        shippingFee: 30000,
        totalAmount: 275000,
      });
      expect(orderService.calculateTotals(500000)).toEqual({
        subtotalAmount: 500000,
        shippingFee: 0,
        totalAmount: 500000,
      });
    });

    it('deducts stock atomically on order creation, blocks overselling, preserves snapshots, and handles bank transfer', () => {
      const user = authService.login('customer@kasashop.vn', 'Customer123!');

      // Add 1x KASA-004 (520k -> free shipping, initial stock 15)
      cartService.addItem(user.id, 'prod-004', 2);
      const preview = orderService.previewCheckout(user.id);
      expect(preview.shippingFee).toBe(0);
      expect(preview.totalAmount).toBe(1040000);

      // Simulate stock dropping below cart quantity before placing order (BR-003)
      const prodsBefore = storage.readCollection<Product[]>(
        storage.STORAGE_KEYS.products,
        [],
      );
      storage.writeCollection(
        storage.STORAGE_KEYS.products,
        prodsBefore.map((p) => (p.id === 'prod-004' ? { ...p, stock: 1 } : p)),
      );
      expect(() =>
        orderService.createOrder(user.id, {
          recipientName: 'Nguyễn Minh Anh',
          recipientPhone: '0912345678',
          shippingAddress: '128 Nguyễn Trãi, Hà Nội',
          paymentMethod: 'BANK_TRANSFER',
        }),
      ).toThrow(/chỉ còn 1/);
      // Stock remains untouched at 1 and cart not cleared
      expect(
        catalogService.getProductBySlug('o-gap-doi-chiu-gio-kasa-stormfold')
          .product.stock,
      ).toBe(1);

      // Adjust cart to 1 and place BANK_TRANSFER order
      cartService.updateItemQuantity(user.id, 'prod-004', 1);
      const created = orderService.createOrder(user.id, {
        recipientName: 'Nguyễn Minh Anh',
        recipientPhone: '0912345678',
        shippingAddress: '128 Nguyễn Trãi, Hà Nội',
        paymentMethod: 'BANK_TRANSFER',
      });

      expect(created.order.status).toBe('PENDING');
      expect(created.order.payment.status).toBe('UNPAID');
      expect(created.bankTransferInfo?.transferContent).toContain(
        created.order.orderCode,
      );
      expect(cartService.getCart(user.id).items).toHaveLength(0);
      expect(
        catalogService.getProductBySlug('o-gap-doi-chiu-gio-kasa-stormfold')
          .product.stock,
      ).toBe(0);

      // Confirm transfer transitions UNPAID -> PENDING_VERIFICATION while Order stays PENDING
      const confirmedPay = orderService.confirmBankTransfer(
        user.id,
        created.order.id,
      );
      expect(confirmedPay.status).toBe('PENDING');
      expect(confirmedPay.payment.status).toBe('PENDING_VERIFICATION');

      // Cannot confirm transfer twice
      expect(() =>
        orderService.confirmBankTransfer(user.id, created.order.id),
      ).toThrow();
    });

    it('cancels PENDING orders restoring stock (BR-004) and blocks cancelling SHIPPING/COMPLETED', () => {
      const user = authService.login('customer@kasashop.vn', 'Customer123!');

      // Seeded ord-demo-003 is PENDING with 1x prod-001 (stock 35)
      const beforeStock = catalogService.getProductBySlug(
        'o-gap-3-tu-dong-kasa-compact',
      ).product.stock;

      const cancelled = orderService.cancelOrder(
        user.id,
        'ord-demo-003',
        'Đổi ý',
      );
      expect(cancelled.status).toBe('CANCELLED');

      const afterStock = catalogService.getProductBySlug(
        'o-gap-3-tu-dong-kasa-compact',
      ).product.stock;
      expect(afterStock).toBe(beforeStock + 1);

      // Seeded ord-demo-002 is SHIPPING -> cannot cancel
      expect(() =>
        orderService.cancelOrder(user.id, 'ord-demo-002'),
      ).toThrow(/Chờ xác nhận/);

      // Seeded ord-demo-001 is COMPLETED -> cannot cancel
      expect(() =>
        orderService.cancelOrder(user.id, 'ord-demo-001'),
      ).toThrow(/Chờ xác nhận/);
    });
  });
});
