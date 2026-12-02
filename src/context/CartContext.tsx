import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { apiRequest } from '../services/api';
import type { Cart, CartItem, Product } from '../types';
import { getProductThumbnail } from '../utils/format';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const GUEST_CART_KEY = 'kasa_guest_cart';
const FREE_SHIPPING_THRESHOLD = 500000;
const STANDARD_SHIPPING_FEE = 30000;

interface LocalCartEntry {
  productId: number;
  quantity: number;
}

const EMPTY_CART: Cart = {
  id: null,
  items: [],
  subtotal: 0,
  shippingFeePreview: 0,
  freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
  totalPreview: 0,
  totalQuantity: 0,
  hasIssues: false,
};

function readLocalCart(): LocalCartEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x) =>
        Number.isInteger(x?.productId) &&
        x.productId > 0 &&
        Number.isInteger(x?.quantity) &&
        x.quantity >= 1,
    );
  } catch {
    return [];
  }
}

function writeLocalCart(entries: LocalCartEntry[]) {
  if (entries.length === 0) {
    localStorage.removeItem(GUEST_CART_KEY);
  } else {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(entries));
  }
}

interface CartContextValue {
  cart: Cart;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (product: Product, quantity?: number) => Promise<boolean>;
  updateQuantity: (itemIdOrProductId: number, quantity: number) => Promise<void>;
  removeItem: (itemIdOrProductId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  mergeGuestCartAfterLogin: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const hydrateGuestCart = useCallback(async () => {
    const entries = readLocalCart();
    if (entries.length === 0) {
      setCart(EMPTY_CART);
      return;
    }

    setLoading(true);
    try {
      const ids = entries.map((e) => e.productId).join(',');
      const res = await apiRequest<{ items: Product[] }>(
        `/products?ids=${ids}&limit=48`,
        { auth: false },
      );
      const productMap = new Map(res.data.items.map((p) => [p.id, p]));

      let subtotal = 0;
      let totalQuantity = 0;
      let hasIssues = false;
      const hydratedItems: CartItem[] = [];

      for (const entry of entries) {
        const prod = productMap.get(entry.productId);
        if (!prod) {
          hasIssues = true;
          hydratedItems.push({
            id: entry.productId,
            productId: entry.productId,
            quantity: entry.quantity,
            lineTotal: 0,
            isAvailable: false,
            exceedsStock: false,
            issueMessage: 'Sản phẩm đã ngừng kinh doanh hoặc không còn tồn tại.',
            product: {
              id: entry.productId,
              skuCode: 'N/A',
              name: `Sản phẩm #${entry.productId}`,
              slug: '',
              price: 0,
              stock: 0,
              status: 'INACTIVE',
              thumbnailUrl: '/placeholders/umbrella-default.svg',
              category: { id: 0, name: 'Không khả dụng', slug: '' },
            },
          });
          continue;
        }

        const isAvailable = prod.status === 'ACTIVE' && prod.stock > 0;
        const exceedsStock = entry.quantity > prod.stock;
        if (!isAvailable || exceedsStock) hasIssues = true;

        const lineTotal = prod.price * entry.quantity;
        subtotal += lineTotal;
        totalQuantity += entry.quantity;

        hydratedItems.push({
          id: prod.id,
          productId: prod.id,
          quantity: entry.quantity,
          lineTotal,
          isAvailable,
          exceedsStock,
          issueMessage:
            prod.stock <= 0
              ? 'Sản phẩm đã hết hàng.'
              : exceedsStock
                ? `Chỉ còn ${prod.stock} sản phẩm trong kho.`
                : null,
          product: {
            id: prod.id,
            skuCode: prod.skuCode,
            name: prod.name,
            slug: prod.slug,
            price: prod.price,
            stock: prod.stock,
            status: prod.status,
            thumbnailUrl: getProductThumbnail(prod.images),
            category: prod.category,
          },
        });
      }

      const shippingFeePreview =
        subtotal <= 0
          ? 0
          : subtotal >= FREE_SHIPPING_THRESHOLD
            ? 0
            : STANDARD_SHIPPING_FEE;

      setCart({
        id: null,
        items: hydratedItems,
        subtotal,
        shippingFeePreview,
        freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
        totalPreview: subtotal + shippingFeePreview,
        totalQuantity,
        hasIssues,
      });
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;
    if (!user) {
      await hydrateGuestCart();
      return;
    }
    if (user.role !== 'customer') {
      setCart(EMPTY_CART);
      return;
    }

    setLoading(true);
    try {
      const res = await apiRequest<{ cart: Cart }>('/cart');
      setCart(res.data.cart);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [authLoading, hydrateGuestCart, user]);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const mergeGuestCartAfterLogin = useCallback(async () => {
    const localEntries = readLocalCart();
    if (localEntries.length === 0) {
      const res = await apiRequest<{ cart: Cart }>('/cart');
      setCart(res.data.cart);
      return;
    }

    const res = await apiRequest<{ cart: Cart; warnings: string[] }>(
      '/cart/merge',
      {
        method: 'POST',
        body: JSON.stringify({ items: localEntries }),
      },
    );
    localStorage.removeItem(GUEST_CART_KEY);
    setCart(res.data.cart);

    if (res.data.warnings && res.data.warnings.length > 0) {
      showToast(res.data.warnings[0], 'info');
    } else {
      showToast('Đã đồng bộ giỏ hàng tạm vào tài khoản của bạn.', 'success');
    }
  }, [showToast]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1): Promise<boolean> => {
      if (user?.role === 'admin') {
        showToast(
          'Tài khoản Admin không tham gia mua sắm. Vui lòng dùng tài khoản Khách hàng.',
          'info',
        );
        return false;
      }

      if (product.stock <= 0 || product.status !== 'ACTIVE') {
        showToast('Sản phẩm hiện đã hết hàng hoặc ngừng kinh doanh.', 'error');
        return false;
      }

      if (!user) {
        const entries = readLocalCart();
        const idx = entries.findIndex((e) => e.productId === product.id);
        const currentQty = idx >= 0 ? entries[idx].quantity : 0;
        const nextQty = currentQty + quantity;
        if (nextQty > product.stock) {
          showToast(
            `Số lượng vượt quá tồn kho hiện có (${product.stock}).`,
            'error',
          );
          return false;
        }
        if (idx >= 0) {
          entries[idx].quantity = nextQty;
        } else {
          entries.push({ productId: product.id, quantity });
        }
        writeLocalCart(entries);
        await hydrateGuestCart();
        showToast(`Đã thêm "${product.name}" vào giỏ hàng.`, 'success');
        return true;
      }

      try {
        const res = await apiRequest<{ cart: Cart }>('/cart/items', {
          method: 'POST',
          body: JSON.stringify({ productId: product.id, quantity }),
        });
        setCart(res.data.cart);
        showToast(`Đã thêm "${product.name}" vào giỏ hàng.`, 'success');
        return true;
      } catch (err) {
        showToast((err as Error).message, 'error');
        return false;
      }
    },
    [hydrateGuestCart, showToast, user],
  );

  const updateQuantity = useCallback(
    async (itemIdOrProductId: number, quantity: number) => {
      if (quantity < 1) return;

      if (!user) {
        const entries = readLocalCart();
        const target = entries.find((e) => e.productId === itemIdOrProductId);
        if (!target) return;
        const itemObj = cart.items.find(
          (i) => i.productId === itemIdOrProductId,
        );
        if (itemObj && quantity > itemObj.product.stock) {
          showToast(
            `Chỉ còn ${itemObj.product.stock} sản phẩm trong kho.`,
            'error',
          );
          return;
        }
        target.quantity = quantity;
        writeLocalCart(entries);
        await hydrateGuestCart();
        return;
      }

      try {
        const res = await apiRequest<{ cart: Cart }>(
          `/cart/items/${itemIdOrProductId}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ quantity }),
          },
        );
        setCart(res.data.cart);
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    },
    [cart.items, hydrateGuestCart, showToast, user],
  );

  const removeItem = useCallback(
    async (itemIdOrProductId: number) => {
      if (!user) {
        const next = readLocalCart().filter(
          (e) => e.productId !== itemIdOrProductId,
        );
        writeLocalCart(next);
        await hydrateGuestCart();
        showToast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
        return;
      }

      try {
        const res = await apiRequest<{ cart: Cart }>(
          `/cart/items/${itemIdOrProductId}`,
          { method: 'DELETE' },
        );
        setCart(res.data.cart);
        showToast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    },
    [hydrateGuestCart, showToast, user],
  );

  const clearCart = useCallback(async () => {
    if (!user) {
      localStorage.removeItem(GUEST_CART_KEY);
      setCart(EMPTY_CART);
      return;
    }

    try {
      const res = await apiRequest<{ cart: Cart }>('/cart', {
        method: 'DELETE',
      });
      setCart(res.data.cart);
    } catch {
      // Ignore clear error
    }
  }, [user]);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        mergeGuestCartAfterLogin,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
