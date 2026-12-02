import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import * as cartService from '../services/cartService';
import type { CartView, ProductWithCategory } from '../types';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const EMPTY_CART: CartView = {
  items: [],
  subtotal: 0,
  shippingFeePreview: 0,
  freeShippingThreshold: cartService.FREE_SHIPPING_THRESHOLD,
  totalPreview: 0,
  totalQuantity: 0,
  hasIssues: false,
};

interface CartContextValue {
  cart: CartView;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (
    product: ProductWithCategory,
    quantity?: number,
  ) => Promise<boolean>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeItem: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  mergeGuestCartAfterAuth: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartView>(EMPTY_CART);
  const [loading, setLoading] = useState(false);

  const isAuthenticated = Boolean(user);

  const refreshCart = useCallback(async () => {
    if (authLoading) return;
    setLoading(true);
    try {
      const nextCart = await cartService.getCart(isAuthenticated);
      setCart(nextCart);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    void refreshCart();
  }, [refreshCart]);

  const mergeGuestCartAfterAuth = useCallback(async () => {
    try {
      const result = await cartService.mergeGuestCart();
      setCart(result.cart);
      if (result.warnings.length > 0) {
        showToast(result.warnings[0], 'info');
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  }, [showToast]);

  const addToCart = useCallback(
    async (product: ProductWithCategory, quantity = 1): Promise<boolean> => {
      try {
        const nextCart = await cartService.addItem(
          isAuthenticated,
          product,
          quantity,
        );
        setCart(nextCart);
        showToast(`Đã thêm "${product.name}" vào giỏ hàng.`, 'success');
        return true;
      } catch (err) {
        showToast((err as Error).message, 'error');
        return false;
      }
    },
    [isAuthenticated, showToast],
  );

  const updateQuantity = useCallback(
    async (productId: string, quantity: number) => {
      try {
        const nextCart = await cartService.updateItemQuantity(
          isAuthenticated,
          productId,
          quantity,
        );
        setCart(nextCart);
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    },
    [isAuthenticated, showToast],
  );

  const removeItem = useCallback(
    async (productId: string) => {
      try {
        const nextCart = await cartService.removeItem(isAuthenticated, productId);
        setCart(nextCart);
        showToast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    },
    [isAuthenticated, showToast],
  );

  const clearCart = useCallback(async () => {
    try {
      const nextCart = await cartService.clearCart(isAuthenticated);
      setCart(nextCart);
    } catch (err) {
      showToast((err as Error).message, 'error');
    }
  }, [isAuthenticated, showToast]);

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
        mergeGuestCartAfterAuth,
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
