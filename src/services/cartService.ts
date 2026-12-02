import type {
  CartItemView,
  CartProductSummary,
  CartView,
  ProductWithCategory,
} from '../types';
import { getProductThumbnail } from '../utils/format';
import { apiRequest } from './api';
import { calculateTotals, FREE_SHIPPING_THRESHOLD } from './orderService';

export { FREE_SHIPPING_THRESHOLD };

const GUEST_CART_KEY = 'kasa_guest_cart';

export interface GuestStoredItem {
  productId: string;
  quantity: number;
  addedAt: string;
  product: CartProductSummary;
}

export function readGuestCartItems(): GuestStoredItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GuestStoredItem[]) : [];
  } catch {
    return [];
  }
}

function writeGuestCartItems(items: GuestStoredItem[]): void {
  window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
}

export function clearGuestCartStorage(): void {
  window.localStorage.removeItem(GUEST_CART_KEY);
}

function toCartProductSummary(product: ProductWithCategory): CartProductSummary {
  return {
    id: product.id,
    skuCode: product.skuCode,
    name: product.name,
    slug: product.slug,
    price: product.price,
    stock: product.stock,
    status: product.status,
    thumbnailUrl: getProductThumbnail(product.images),
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
    },
  };
}

export function buildGuestCartView(): CartView {
  const stored = readGuestCartItems();
  if (stored.length === 0) {
    return {
      items: [],
      subtotal: 0,
      shippingFeePreview: 0,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      totalPreview: 0,
      totalQuantity: 0,
      hasIssues: false,
    };
  }

  let subtotal = 0;
  let totalQuantity = 0;
  let hasIssues = false;

  const items: CartItemView[] = stored.map((entry) => {
    const p = entry.product;
    const isAvailable = p.status === 'ACTIVE' && p.stock > 0;
    const exceedsStock = entry.quantity > p.stock;
    let issueMessage: string | null = null;
    if (p.status !== 'ACTIVE') {
      issueMessage = 'Sản phẩm hiện đã ngừng kinh doanh.';
    } else if (p.stock <= 0) {
      issueMessage = 'Sản phẩm đã hết hàng.';
    } else if (exceedsStock) {
      issueMessage = `Chỉ còn ${p.stock} sản phẩm trong kho.`;
    }
    if (!isAvailable || exceedsStock) {
      hasIssues = true;
    }

    const lineTotal = p.price * entry.quantity;
    subtotal += lineTotal;
    totalQuantity += entry.quantity;

    return {
      productId: entry.productId,
      quantity: entry.quantity,
      lineTotal,
      isAvailable,
      exceedsStock,
      issueMessage,
      product: p,
    };
  });

  const totals = calculateTotals(subtotal);
  return {
    items,
    subtotal,
    shippingFeePreview: totals.shippingFee,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    totalPreview: totals.totalAmount,
    totalQuantity,
    hasIssues,
  };
}

export async function getCart(isAuthenticated: boolean): Promise<CartView> {
  if (!isAuthenticated) {
    return buildGuestCartView();
  }
  const res = await apiRequest<CartView>('/cart', { auth: true });
  return res.data;
}

export async function addItem(
  isAuthenticated: boolean,
  product: ProductWithCategory,
  quantity = 1,
): Promise<CartView> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('Số lượng phải lớn hơn hoặc bằng 1.');
  }

  if (isAuthenticated) {
    const res = await apiRequest<CartView>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ productId: product.id, quantity }),
    });
    return res.data;
  }

  if (product.status !== 'ACTIVE') {
    throw new Error('Sản phẩm hiện đã ngừng kinh doanh.');
  }
  if (product.stock <= 0) {
    throw new Error('Sản phẩm đã hết hàng.');
  }

  const items = readGuestCartItems();
  const existing = items.find((item) => item.productId === product.id);
  const nextQty = (existing?.quantity ?? 0) + quantity;
  if (nextQty > product.stock) {
    throw new Error(
      `Số lượng vượt quá tồn kho hiện có (còn ${product.stock} sản phẩm).`,
    );
  }

  const summary = toCartProductSummary(product);
  if (existing) {
    existing.quantity = nextQty;
    existing.product = summary;
  } else {
    items.push({
      productId: product.id,
      quantity,
      addedAt: new Date().toISOString(),
      product: summary,
    });
  }
  writeGuestCartItems(items);
  return buildGuestCartView();
}

export async function updateItemQuantity(
  isAuthenticated: boolean,
  productId: string,
  quantity: number,
): Promise<CartView> {
  if (isAuthenticated) {
    const res = await apiRequest<CartView>(
      `/cart/items/${encodeURIComponent(productId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      },
    );
    return res.data;
  }

  const items = readGuestCartItems();
  const idx = items.findIndex((item) => item.productId === productId);
  if (idx === -1) {
    throw new Error('Sản phẩm không có trong giỏ hàng.');
  }
  if (quantity <= 0) {
    items.splice(idx, 1);
    writeGuestCartItems(items);
    return buildGuestCartView();
  }
  if (quantity > items[idx].product.stock) {
    throw new Error(
      `Số lượng vượt quá tồn kho hiện có (còn ${items[idx].product.stock} sản phẩm).`,
    );
  }
  items[idx].quantity = quantity;
  writeGuestCartItems(items);
  return buildGuestCartView();
}

export async function removeItem(
  isAuthenticated: boolean,
  productId: string,
): Promise<CartView> {
  if (isAuthenticated) {
    const res = await apiRequest<CartView>(
      `/cart/items/${encodeURIComponent(productId)}`,
      { method: 'DELETE' },
    );
    return res.data;
  }

  const filtered = readGuestCartItems().filter(
    (item) => item.productId !== productId,
  );
  writeGuestCartItems(filtered);
  return buildGuestCartView();
}

export async function clearCart(isAuthenticated: boolean): Promise<CartView> {
  if (isAuthenticated) {
    const res = await apiRequest<CartView>('/cart', { method: 'DELETE' });
    return res.data;
  }
  clearGuestCartStorage();
  return buildGuestCartView();
}

export async function mergeGuestCart(): Promise<{
  cart: CartView;
  warnings: string[];
}> {
  const guestItems = readGuestCartItems();
  if (guestItems.length === 0) {
    const cart = await getCart(true);
    return { cart, warnings: [] };
  }

  const res = await apiRequest<{ cart: CartView; warnings: string[] }>(
    '/cart/merge',
    {
      method: 'POST',
      body: JSON.stringify({
        items: guestItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      }),
    },
  );
  clearGuestCartStorage();
  return res.data;
}
