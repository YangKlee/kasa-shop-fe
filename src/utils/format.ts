import type {
  CanopyMaterial,
  FrameMaterial,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ProductColor,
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

export interface ProductColorMeta {
  label: string;
  swatchBackground: string;
  isLight?: boolean;
}

export const PRODUCT_COLOR_META: Record<ProductColor, ProductColorMeta> = {
  BLACK: { label: 'Đen', swatchBackground: '#1F1F23' },
  WHITE: { label: 'Trắng', swatchBackground: '#FFFFFF', isLight: true },
  PINK: { label: 'Hồng', swatchBackground: '#F49BB4' },
  RED: { label: 'Đỏ', swatchBackground: '#D93848' },
  BLUE: { label: 'Xanh dương', swatchBackground: '#3B82F6' },
  NAVY: { label: 'Xanh navy', swatchBackground: '#1E3A5F' },
  GREEN: { label: 'Xanh lá', swatchBackground: '#2F855A' },
  YELLOW: { label: 'Vàng', swatchBackground: '#F2C94C', isLight: true },
  BEIGE: { label: 'Be / Kem', swatchBackground: '#E8D5B7', isLight: true },
  GRAY: { label: 'Xám', swatchBackground: '#8E949E' },
  PURPLE: { label: 'Tím', swatchBackground: '#8B5CF6' },
  BROWN: { label: 'Nâu', swatchBackground: '#8B5A2B' },
  TRANSPARENT: {
    label: 'Trong suốt',
    swatchBackground:
      'repeating-conic-gradient(#cbd5e1 0% 25%, #ffffff 0% 50%) 50% / 8px 8px',
    isLight: true,
  },
  MULTICOLOR: {
    label: 'Nhiều màu',
    swatchBackground:
      'conic-gradient(#EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6, #EC4899, #EF4444)',
  },
};

export const PRODUCT_COLOR_OPTIONS: Array<
  { value: ProductColor } & ProductColorMeta
> = (Object.keys(PRODUCT_COLOR_META) as ProductColor[]).map((value) => ({
  value,
  ...PRODUCT_COLOR_META[value],
}));

export function getProductColorMeta(color?: string | null): ProductColorMeta {
  if (color && color in PRODUCT_COLOR_META) {
    return PRODUCT_COLOR_META[color as ProductColor];
  }
  return {
    label: color || 'Chưa rõ',
    swatchBackground: '#E5E7EB',
    isLight: true,
  };
}

export const CANOPY_MATERIAL_META: Record<CanopyMaterial, string> = {
  PONGEE: 'Vải Pongee chống thấm',
  PONGEE_UV: 'Vải Pongee phủ chống UV (UPF 50+)',
  POLYESTER: 'Vải Polyester',
  NYLON: 'Vải Nylon',
  VINYL_BLACK: 'Vải phủ Vinyl đen cản nắng',
  PVC_TRANSPARENT: 'Nhựa PVC / POE trong suốt',
  OILED_PAPER: 'Giấy dầu truyền thống (Wagasa)',
  SILK_LACE: 'Lụa / Ren nghệ thuật',
};

export const CANOPY_MATERIAL_OPTIONS: Array<{
  value: CanopyMaterial;
  label: string;
}> = (Object.keys(CANOPY_MATERIAL_META) as CanopyMaterial[]).map((value) => ({
  value,
  label: CANOPY_MATERIAL_META[value],
}));

export function getCanopyMaterialLabel(material?: string | null): string {
  if (material && material in CANOPY_MATERIAL_META) {
    return CANOPY_MATERIAL_META[material as CanopyMaterial];
  }
  return material || 'Chưa rõ';
}

export const FRAME_MATERIAL_META: Record<FrameMaterial, string> = {
  ALUMINUM_ALLOY: 'Hợp kim nhôm',
  CARBON_FIBER: 'Sợi Carbon',
  FIBERGLASS: 'Sợi thủy tinh chống gió',
  STAINLESS_STEEL: 'Thép không gỉ',
  IRON_STEEL: 'Thép sơn tĩnh điện',
  WOOD: 'Gỗ tự nhiên',
  BAMBOO: 'Tre truyền thống (Wagasa)',
  MIXED_COMPOSITE: 'Hợp kim kết hợp gỗ / sợi thủy tinh',
};

export const FRAME_MATERIAL_OPTIONS: Array<{
  value: FrameMaterial;
  label: string;
}> = (Object.keys(FRAME_MATERIAL_META) as FrameMaterial[]).map((value) => ({
  value,
  label: FRAME_MATERIAL_META[value],
}));

export function getFrameMaterialLabel(material?: string | null): string {
  if (material && material in FRAME_MATERIAL_META) {
    return FRAME_MATERIAL_META[material as FrameMaterial];
  }
  return material || 'Chưa rõ';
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
