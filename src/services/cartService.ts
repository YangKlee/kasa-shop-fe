import {
  ServiceError,
  type CartItemView,
  type CartView,
  type Category,
  type Product,
  type StoredCartItem,
} from '../types';
import {
  readCollection,
  STORAGE_KEYS,
  type UserCartsMap,
  writeCollection,
} from './storage';

export const FREE_SHIPPING_THRESHOLD = 500000;
export const STANDARD_SHIPPING_FEE = 30000;

export function calculateShippingFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}

function readRawCartItems(userId: string | null): StoredCartItem[] {
  if (!userId) {
    return readCollection<StoredCartItem[]>(STORAGE_KEYS.guestCart, []);
  }
  const carts = readCollection<UserCartsMap>(STORAGE_KEYS.carts, {});
  return carts[userId] ?? [];
}

function writeRawCartItems(
  userId: string | null,
  items: StoredCartItem[],
): void {
  if (!userId) {
    writeCollection(STORAGE_KEYS.guestCart, items);
    return;
  }
  const carts = readCollection<UserCartsMap>(STORAGE_KEYS.carts, {});
  carts[userId] = items;
  writeCollection(STORAGE_KEYS.carts, carts);
}

function getThumbUrl(product: Product): string {
  const thumb = product.images.find((i) => i.isThumbnail) ?? product.images[0];
  return thumb?.imageUrl ?? '/images/products/fallback.svg';
}

export function getCart(userId: string | null): CartView {
  const rawItems = readRawCartItems(userId);
  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);

  const prodMap = new Map(products.map((p) => [p.id, p]));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  let subtotal = 0;
  let totalQuantity = 0;
  let hasIssues = false;

  const items: CartItemView[] = rawItems.map((entry) => {
    const prod = prodMap.get(entry.productId);
    const cat = prod ? catMap.get(prod.categoryId) : undefined;

    if (!prod || !cat || prod.status !== 'ACTIVE' || cat.status !== 'ACTIVE') {
      hasIssues = true;
      return {
        productId: entry.productId,
        quantity: entry.quantity,
        lineTotal: 0,
        isAvailable: false,
        exceedsStock: false,
        issueMessage: 'Sản phẩm đã ngừng kinh doanh hoặc không còn tồn tại.',
        product: {
          id: entry.productId,
          skuCode: prod?.skuCode ?? 'N/A',
          name: prod?.name ?? `Sản phẩm #${entry.productId}`,
          slug: prod?.slug ?? '',
          price: 0,
          stock: 0,
          status: 'INACTIVE',
          thumbnailUrl: prod
            ? getThumbUrl(prod)
            : '/images/products/fallback.svg',
          category: {
            id: cat?.id ?? '',
            name: cat?.name ?? 'Không khả dụng',
            slug: cat?.slug ?? '',
          },
        },
      };
    }

    const isAvailable = prod.stock > 0;
    const exceedsStock = entry.quantity > prod.stock;
    if (!isAvailable || exceedsStock) {
      hasIssues = true;
    }

    const lineTotal = prod.price * entry.quantity;
    subtotal += lineTotal;
    totalQuantity += entry.quantity;

    return {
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
        thumbnailUrl: getThumbUrl(prod),
        category: {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
        },
      },
    };
  });

  const shippingFeePreview = calculateShippingFee(subtotal);

  return {
    items,
    subtotal,
    shippingFeePreview,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    totalPreview: subtotal + shippingFeePreview,
    totalQuantity,
    hasIssues,
  };
}

export function addItem(
  userId: string | null,
  productId: string,
  quantity = 1,
): CartView {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ServiceError('Số lượng sản phẩm phải từ 1 trở lên.', 'quantity');
  }

  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);
  const prod = products.find((p) => p.id === productId);
  const cat = prod
    ? categories.find((c) => c.id === prod.categoryId)
    : undefined;

  if (!prod || !cat || prod.status !== 'ACTIVE' || cat.status !== 'ACTIVE') {
    throw new ServiceError('Sản phẩm không tồn tại hoặc đã ngừng kinh doanh.');
  }

  if (prod.stock <= 0) {
    throw new ServiceError('Sản phẩm này hiện đã hết hàng.');
  }

  const currentItems = readRawCartItems(userId);
  const idx = currentItems.findIndex((i) => i.productId === productId);
  const existingQty = idx >= 0 ? currentItems[idx].quantity : 0;
  const nextQty = existingQty + quantity;

  if (nextQty > prod.stock) {
    throw new ServiceError(
      `Số lượng yêu cầu vượt quá tồn kho hiện có (${prod.stock}).`,
      'quantity',
    );
  }

  if (idx >= 0) {
    currentItems[idx] = { ...currentItems[idx], quantity: nextQty };
  } else {
    currentItems.push({
      productId,
      quantity: nextQty,
      addedAt: new Date().toISOString(),
    });
  }

  writeRawCartItems(userId, currentItems);
  return getCart(userId);
}

export function updateItemQuantity(
  userId: string | null,
  productId: string,
  quantity: number,
): CartView {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new ServiceError('Số lượng sản phẩm phải từ 1 trở lên.', 'quantity');
  }

  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);
  const prod = products.find((p) => p.id === productId);
  const cat = prod
    ? categories.find((c) => c.id === prod.categoryId)
    : undefined;

  if (!prod || !cat || prod.status !== 'ACTIVE' || cat.status !== 'ACTIVE') {
    throw new ServiceError('Sản phẩm này đã ngừng kinh doanh.');
  }

  if (quantity > prod.stock) {
    throw new ServiceError(
      `Số lượng yêu cầu vượt quá tồn kho hiện có (${prod.stock}).`,
      'quantity',
    );
  }

  const currentItems = readRawCartItems(userId);
  const idx = currentItems.findIndex((i) => i.productId === productId);
  if (idx === -1) {
    throw new ServiceError('Không tìm thấy sản phẩm trong giỏ hàng.');
  }

  currentItems[idx] = { ...currentItems[idx], quantity };
  writeRawCartItems(userId, currentItems);
  return getCart(userId);
}

export function removeItem(
  userId: string | null,
  productId: string,
): CartView {
  const next = readRawCartItems(userId).filter(
    (i) => i.productId !== productId,
  );
  writeRawCartItems(userId, next);
  return getCart(userId);
}

export function clearCart(userId: string | null): CartView {
  writeRawCartItems(userId, []);
  return getCart(userId);
}

export function mergeGuestCart(userId: string): {
  cart: CartView;
  warnings: string[];
} {
  const guestItems = readRawCartItems(null);
  if (guestItems.length === 0) {
    return { cart: getCart(userId), warnings: [] };
  }

  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);
  const prodMap = new Map(products.map((p) => [p.id, p]));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const aggregated = new Map<string, number>();
  for (const item of guestItems) {
    aggregated.set(
      item.productId,
      (aggregated.get(item.productId) ?? 0) + item.quantity,
    );
  }

  const userItems = readRawCartItems(userId);
  const warnings: string[] = [];

  for (const [productId, guestQty] of aggregated.entries()) {
    const prod = prodMap.get(productId);
    const cat = prod ? catMap.get(prod.categoryId) : undefined;

    if (!prod || !cat || prod.status !== 'ACTIVE' || cat.status !== 'ACTIVE') {
      warnings.push(
        `Một sản phẩm trong giỏ tạm đã ngừng kinh doanh và được bỏ qua.`,
      );
      continue;
    }

    if (prod.stock <= 0) {
      warnings.push(
        `Sản phẩm "${prod.name}" đã hết hàng và được bỏ qua khi đồng bộ.`,
      );
      continue;
    }

    const idx = userItems.findIndex((i) => i.productId === productId);
    const existingQty = idx >= 0 ? userItems[idx].quantity : 0;
    const desired = existingQty + guestQty;
    const finalQty = Math.min(desired, prod.stock);

    if (finalQty < desired) {
      warnings.push(
        `Số lượng "${prod.name}" được điều chỉnh về tối đa tồn kho (${prod.stock}).`,
      );
    }

    if (idx >= 0) {
      userItems[idx] = { ...userItems[idx], quantity: finalQty };
    } else {
      userItems.push({
        productId,
        quantity: finalQty,
        addedAt: new Date().toISOString(),
      });
    }
  }

  writeRawCartItems(userId, userItems);
  writeRawCartItems(null, []);

  return { cart: getCart(userId), warnings };
}
