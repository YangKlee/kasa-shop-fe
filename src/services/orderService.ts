import {
  ServiceError,
  type BankTransferInfo,
  type Category,
  type CheckoutPreview,
  type Order,
  type OrderItem,
  type OrderStatus,
  type PaymentMethod,
  type Product,
  type User,
} from '../types';
import {
  calculateShippingFee,
  clearCart,
  getCart,
} from './cartService';
import { readCollection, STORAGE_KEYS, writeCollection } from './storage';

const PHONE_REGEX = /^0\d{9,10}$/;

export function calculateTotals(subtotal: number) {
  const shippingFee = calculateShippingFee(subtotal);
  return {
    subtotalAmount: subtotal,
    shippingFee,
    totalAmount: subtotal + shippingFee,
  };
}

export function buildBankTransferInfo(
  orderCode: string,
  amount: number,
): BankTransferInfo {
  return {
    bankName: 'Vietcombank',
    accountNumber: '1028889999',
    accountHolder: 'KASA SHOP VIETNAM',
    transferContent: `KASA ${orderCode}`,
    amount,
  };
}

function generateOrderCode(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `KS-${y}${m}${d}-${suffix}`;
}

export function previewCheckout(userId: string): CheckoutPreview {
  const users = readCollection<User[]>(STORAGE_KEYS.users, []);
  const user = users.find((u) => u.id === userId);
  if (!user) {
    throw new ServiceError('Vui lòng đăng nhập để đặt hàng.');
  }

  const cart = getCart(userId);
  if (cart.items.length === 0) {
    throw new ServiceError('Giỏ hàng của bạn đang trống.');
  }

  const items = cart.items.map((item) => {
    if (!item.isAvailable || item.exceedsStock) {
      throw new ServiceError(
        item.issueMessage ||
          `Sản phẩm "${item.product.name}" hiện không khả dụng.`,
      );
    }

    return {
      productId: item.productId,
      skuCode: item.product.skuCode,
      name: item.product.name,
      slug: item.product.slug,
      unitPrice: item.product.price,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      thumbnailUrl: item.product.thumbnailUrl,
    };
  });

  const totals = calculateTotals(cart.subtotal);

  return {
    items,
    ...totals,
    defaultRecipient: {
      recipientName: user.fullName,
      recipientPhone: user.phone,
      shippingAddress: user.defaultAddress ?? '',
    },
  };
}

export interface CreateOrderInput {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string;
  paymentMethod: PaymentMethod;
}

export function createOrder(
  userId: string,
  input: CreateOrderInput,
): { order: Order; bankTransferInfo: BankTransferInfo | null } {
  const recipientName = input.recipientName.trim();
  const recipientPhone = input.recipientPhone.trim();
  const shippingAddress = input.shippingAddress.trim();
  const note = input.note?.trim() || null;

  if (recipientName.length < 2 || recipientName.length > 100) {
    throw new ServiceError(
      'Tên người nhận phải từ 2 đến 100 ký tự.',
      'recipientName',
    );
  }
  if (!PHONE_REGEX.test(recipientPhone)) {
    throw new ServiceError(
      'Số điện thoại người nhận không hợp lệ (10–11 số, bắt đầu bằng 0).',
      'recipientPhone',
    );
  }
  if (shippingAddress.length < 5 || shippingAddress.length > 255) {
    throw new ServiceError(
      'Địa chỉ giao hàng phải từ 5 đến 255 ký tự.',
      'shippingAddress',
    );
  }
  if (input.paymentMethod !== 'COD' && input.paymentMethod !== 'BANK_TRANSFER') {
    throw new ServiceError(
      'Phương thức thanh toán phải là COD hoặc BANK_TRANSFER.',
      'paymentMethod',
    );
  }

  const cart = getCart(userId);
  if (cart.items.length === 0) {
    throw new ServiceError('Giỏ hàng của bạn đang trống.');
  }

  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const categories = readCollection<Category[]>(STORAGE_KEYS.categories, []);
  const prodMap = new Map(products.map((p) => [p.id, p]));
  const catMap = new Map(categories.map((c) => [c.id, c]));

  // BR-003: Verify ALL items before mutating any stock or order data
  let subtotalAmount = 0;
  const snapshotItems: OrderItem[] = [];

  for (let i = 0; i < cart.items.length; i++) {
    const cartItem = cart.items[i];
    const prod = prodMap.get(cartItem.productId);
    const cat = prod ? catMap.get(prod.categoryId) : undefined;

    if (!prod || !cat || prod.status !== 'ACTIVE' || cat.status !== 'ACTIVE') {
      throw new ServiceError(
        `Sản phẩm "${cartItem.product.name}" đã ngừng kinh doanh.`,
      );
    }

    if (prod.stock < cartItem.quantity) {
      throw new ServiceError(
        `Sản phẩm "${prod.name}" chỉ còn ${prod.stock} chiếc trong kho.`,
      );
    }

    const lineTotal = prod.price * cartItem.quantity;
    subtotalAmount += lineTotal;
    const thumb =
      prod.images.find((img) => img.isThumbnail)?.imageUrl ??
      prod.images[0]?.imageUrl ??
      '/images/products/fallback.svg';

    snapshotItems.push({
      id: `oi-${Date.now()}-${i}`,
      productId: prod.id,
      productNameSnapshot: prod.name,
      thumbnailSnapshot: thumb,
      unitPriceSnapshot: prod.price,
      quantity: cartItem.quantity,
      lineTotal,
    });
  }

  // Deduct stock atomically across all verified items
  const updatedProducts = products.map((prod) => {
    const matched = cart.items.find((ci) => ci.productId === prod.id);
    if (!matched) return prod;
    return {
      ...prod,
      stock: prod.stock - matched.quantity,
    };
  });

  const totals = calculateTotals(subtotalAmount);
  const now = new Date().toISOString();
  const orderCode = generateOrderCode();

  const newOrder: Order = {
    id: `ord-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    orderCode,
    userId,
    recipientName,
    recipientPhone,
    shippingAddress,
    note,
    subtotalAmount: totals.subtotalAmount,
    shippingFee: totals.shippingFee,
    totalAmount: totals.totalAmount,
    status: 'PENDING',
    cancelReason: null,
    cancelledAt: null,
    createdAt: now,
    updatedAt: now,
    items: snapshotItems,
    payment: {
      method: input.paymentMethod,
      status: 'UNPAID',
      amount: totals.totalAmount,
      transferReference:
        input.paymentMethod === 'BANK_TRANSFER' ? `KASA ${orderCode}` : null,
      customerConfirmedAt: null,
      paidAt: null,
    },
  };

  const orders = readCollection<Order[]>(STORAGE_KEYS.orders, []);
  orders.unshift(newOrder);

  writeCollection(STORAGE_KEYS.products, updatedProducts);
  writeCollection(STORAGE_KEYS.orders, orders);
  clearCart(userId);

  const bankTransferInfo =
    input.paymentMethod === 'BANK_TRANSFER'
      ? buildBankTransferInfo(orderCode, newOrder.totalAmount)
      : null;

  return { order: newOrder, bankTransferInfo };
}

export function confirmBankTransfer(userId: string, orderId: string): Order {
  const orders = readCollection<Order[]>(STORAGE_KEYS.orders, []);
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) {
    throw new ServiceError('Không tìm thấy đơn hàng.');
  }

  const order = orders[idx];
  if (order.userId !== userId) {
    throw new ServiceError('Bạn không có quyền thao tác với đơn hàng này.');
  }
  if (order.status === 'CANCELLED') {
    throw new ServiceError(
      'Không thể xác nhận chuyển khoản cho đơn hàng đã hủy.',
    );
  }
  if (order.payment.method !== 'BANK_TRANSFER') {
    throw new ServiceError(
      'Đơn hàng thanh toán COD không hỗ trợ xác nhận chuyển khoản.',
    );
  }
  if (order.payment.status !== 'UNPAID') {
    throw new ServiceError(
      'Trạng thái thanh toán hiện tại không thể xác nhận chuyển khoản lại.',
    );
  }

  const now = new Date().toISOString();
  const updated: Order = {
    ...order,
    updatedAt: now,
    payment: {
      ...order.payment,
      status: 'PENDING_VERIFICATION',
      customerConfirmedAt: now,
    },
  };

  orders[idx] = updated;
  writeCollection(STORAGE_KEYS.orders, orders);
  return updated;
}

export function getUserOrders(
  userId: string,
  status: 'ALL' | OrderStatus = 'ALL',
): Order[] {
  const orders = readCollection<Order[]>(STORAGE_KEYS.orders, []);
  return orders
    .filter(
      (o) =>
        o.userId === userId && (status === 'ALL' || o.status === status),
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
}

export function getUserOrderById(userId: string, orderId: string): Order {
  const orders = readCollection<Order[]>(STORAGE_KEYS.orders, []);
  const found = orders.find((o) => o.id === orderId);
  if (!found) {
    throw new ServiceError('Không tìm thấy đơn hàng.');
  }
  if (found.userId !== userId) {
    throw new ServiceError('Bạn không có quyền xem đơn hàng này.');
  }
  return found;
}

export function cancelOrder(
  userId: string,
  orderId: string,
  cancelReason?: string,
): Order {
  const orders = readCollection<Order[]>(STORAGE_KEYS.orders, []);
  const idx = orders.findIndex((o) => o.id === orderId);
  if (idx === -1) {
    throw new ServiceError('Không tìm thấy đơn hàng.');
  }

  const order = orders[idx];
  if (order.userId !== userId) {
    throw new ServiceError('Bạn không có quyền hủy đơn hàng này.');
  }

  if (order.status !== 'PENDING') {
    throw new ServiceError(
      'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận.',
    );
  }

  // BR-004: Restore stock to products in localStorage
  const products = readCollection<Product[]>(STORAGE_KEYS.products, []);
  const qtyByProductId = new Map<string, number>();
  for (const item of order.items) {
    qtyByProductId.set(
      item.productId,
      (qtyByProductId.get(item.productId) ?? 0) + item.quantity,
    );
  }

  const restoredProducts = products.map((prod) => {
    const qty = qtyByProductId.get(prod.id);
    if (!qty) return prod;
    return {
      ...prod,
      stock: prod.stock + qty,
    };
  });

  const now = new Date().toISOString();
  const updatedOrder: Order = {
    ...order,
    status: 'CANCELLED',
    cancelReason: cancelReason?.trim() || 'Khách hàng chủ động hủy đơn',
    cancelledAt: now,
    updatedAt: now,
  };

  orders[idx] = updatedOrder;
  writeCollection(STORAGE_KEYS.products, restoredProducts);
  writeCollection(STORAGE_KEYS.orders, orders);

  return updatedOrder;
}
