import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductImage,
} from '../types';

export const API_BASE =
  import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1';

export const API_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, '');

export const NO_IMAGE_PLACEHOLDER = '/images/products/no-image.svg';

export function handleProductImageError(e: {
  currentTarget: HTMLImageElement;
}): void {
  e.currentTarget.onerror = null;
  e.currentTarget.src = NO_IMAGE_PLACEHOLDER;
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url || !url.trim()) {
    return NO_IMAGE_PLACEHOLDER;
  }
  const trimmed = url.trim();
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/')) {
    return `${API_ORIGIN}${trimmed}`;
  }
  return trimmed;
}

export function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} ₫`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export function getProductThumbnail(images?: ProductImage[]): string {
  if (!images || images.length === 0) return NO_IMAGE_PLACEHOLDER;
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);
  const thumb = sorted.find((img) => img.isThumbnail);
  return resolveMediaUrl(thumb?.imageUrl ?? sorted[0].imageUrl);
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: 'Chờ xác nhận',
    badgeClass: 'bg-[#FFE8C4] text-[#2D1E24] border-[#F0CFA0]',
  },
  CONFIRMED: {
    label: 'Đã xác nhận',
    badgeClass: 'bg-[#FFDDDD] text-[#2D1E24] border-[#F0BEC4]',
  },
  SHIPPING: {
    label: 'Đang giao hàng',
    badgeClass: 'bg-[#FFCED8] text-[#2D1E24] border-[#EFA8B8]',
  },
  COMPLETED: {
    label: 'Hoàn thành',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  CANCELLED: {
    label: 'Đã hủy',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
  },
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  COD: 'Thanh toán khi nhận hàng (COD)',
  BANK_TRANSFER: 'Chuyển khoản ngân hàng',
};

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badgeClass: string }
> = {
  UNPAID: {
    label: 'Chưa thanh toán',
    badgeClass: 'bg-[#FFF4DE] text-[#5C4750] border-[#E6D2B5]',
  },
  PENDING_VERIFICATION: {
    label: 'Chờ xác nhận thanh toán',
    badgeClass: 'bg-[#FFE8C4] text-[#2D1E24] border-[#F0CFA0]',
  },
  PAID: {
    label: 'Đã thanh toán',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  REFUNDED: {
    label: 'Đã hoàn tiền',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  },
};
