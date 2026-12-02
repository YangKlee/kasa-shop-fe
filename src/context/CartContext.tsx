import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import * as cartService from '../services/cartService';
import type { CartView, Product } from '../types';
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
  refreshCart: () => void;
  addToCart: (product: Product, quantity?: number) => boolean;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  mergeGuestCartForUser: (userId: string) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user, loading: authLoading, dataVersion } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState<CartView>(EMPTY_CART);

  const refreshCart = useCallback(() => {
    if (authLoading) return;
    setCart(cartService.getCart(user?.id ?? null));
  }, [authLoading, user?.id]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart, dataVersion]);

  const mergeGuestCartForUser = useCallback(
    (userId: string) => {
      const result = cartService.mergeGuestCart(userId);
      setCart(result.cart);
      if (result.warnings.length > 0) {
        showToast(result.warnings[0], 'info');
      }
    },
    [showToast],
  );

  const addToCart = useCallback(
    (product: Product, quantity = 1): boolean => {
      try {
        const nextCart = cartService.addItem(
          user?.id ?? null,
          product.id,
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
    [showToast, user?.id],
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      try {
        const nextCart = cartService.updateItemQuantity(
          user?.id ?? null,
          productId,
          quantity,
        );
        setCart(nextCart);
      } catch (err) {
        showToast((err as Error).message, 'error');
      }
    },
    [showToast, user?.id],
  );

  const removeItem = useCallback(
    (productId: string) => {
      const nextCart = cartService.removeItem(user?.id ?? null, productId);
      setCart(nextCart);
      showToast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
    },
    [showToast, user?.id],
  );

  const clearCart = useCallback(() => {
    const nextCart = cartService.clearCart(user?.id ?? null);
    setCart(nextCart);
  }, [user?.id]);

  return (
    <CartContext.Provider
      value={{
        cart,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
        mergeGuestCartForUser,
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
