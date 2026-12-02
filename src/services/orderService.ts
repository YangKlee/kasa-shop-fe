import type {
  CheckoutPreview,
  Order,
  OrderStatus,
  Pagination,
  PaymentMethod,
} from '../types';
import { apiRequest } from './api';

export const SHIPPING_FEE = 30_000;
export const FREE_SHIPPING_THRESHOLD = 500_000;

export function calculateTotals(subtotal: number): {
  subtotalAmount: number;
  shippingFee: number;
  totalAmount: number;
} {
  const shippingFee =
    subtotal <= 0 ? 0 : subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  return {
    subtotalAmount: subtotal,
    shippingFee,
    totalAmount: subtotal + shippingFee,
  };
}

export async function previewCheckout(): Promise<CheckoutPreview> {
  const res = await apiRequest<CheckoutPreview>('/orders/preview', {
    auth: true,
  });
  return res.data;
}

export interface CreateOrderPayload {
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note?: string | null;
  paymentMethod: PaymentMethod;
}

export async function createOrder(payload: CreateOrderPayload): Promise<Order> {
  const res = await apiRequest<Order>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function confirmBankTransfer(orderId: string): Promise<Order> {
  const res = await apiRequest<Order>(
    `/orders/${encodeURIComponent(orderId)}/confirm-transfer`,
    { method: 'POST' },
  );
  return res.data;
}

export async function getUserOrders(
  statusFilter: 'ALL' | OrderStatus = 'ALL',
  page = 1,
  limit = 20,
): Promise<{ items: Order[]; pagination: Pagination }> {
  const sp = new URLSearchParams();
  sp.set('status', statusFilter);
  sp.set('page', String(page));
  sp.set('limit', String(limit));
  const res = await apiRequest<{ items: Order[]; pagination: Pagination }>(
    `/orders?${sp.toString()}`,
    { auth: true },
  );
  return res.data;
}

export async function getUserOrderById(orderId: string): Promise<Order> {
  const res = await apiRequest<Order>(
    `/orders/${encodeURIComponent(orderId)}`,
    { auth: true },
  );
  return res.data;
}

export async function cancelOrder(
  orderId: string,
  reason?: string,
): Promise<Order> {
  const res = await apiRequest<Order>(
    `/orders/${encodeURIComponent(orderId)}/cancel`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  );
  return res.data;
}
