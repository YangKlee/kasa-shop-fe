export type UserRole = 'ADMIN' | 'CUSTOMER';

export type UserStatus = 'ACTIVE' | 'LOCKED';

export type CatalogStatus = 'ACTIVE' | 'INACTIVE';

export type ProductColor =
  | 'BLACK'
  | 'WHITE'
  | 'PINK'
  | 'RED'
  | 'BLUE'
  | 'NAVY'
  | 'GREEN'
  | 'YELLOW'
  | 'BEIGE'
  | 'GRAY'
  | 'PURPLE'
  | 'BROWN'
  | 'TRANSPARENT'
  | 'MULTICOLOR';

export type CanopyMaterial =
  | 'PONGEE'
  | 'PONGEE_UV'
  | 'POLYESTER'
  | 'NYLON'
  | 'VINYL_BLACK'
  | 'PVC_TRANSPARENT'
  | 'OILED_PAPER'
  | 'SILK_LACE';

export type FrameMaterial =
  | 'ALUMINUM_ALLOY'
  | 'CARBON_FIBER'
  | 'FIBERGLASS'
  | 'STAINLESS_STEEL'
  | 'IRON_STEEL'
  | 'WOOD'
  | 'BAMBOO'
  | 'MIXED_COMPOSITE';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'SHIPPING'
  | 'COMPLETED'
  | 'CANCELLED';

export type PaymentMethod = 'COD' | 'BANK_TRANSFER';

export type PaymentStatus =
  | 'UNPAID'
  | 'PENDING_VERIFICATION'
  | 'PAID'
  | 'REFUNDED';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  defaultAddress: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser extends PublicUser {
  _count?: {
    orders: number;
  };
}

export interface Category {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string;
  status: CatalogStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryWithCount extends Category {
  activeProductCount: number;
}

export interface AdminCategory extends Category {
  _count?: {
    products: number;
  };
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  isThumbnail: boolean;
  sortOrder: number;
}

export interface Product {
  id: string;
  categoryId: string;
  skuCode: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  description: string;
  colors: ProductColor[];
  canopyMaterial: CanopyMaterial;
  frameMaterial: FrameMaterial;
  dimensions: string;
  weightGrams: number;
  status: CatalogStatus;
  createdAt: string;
  updatedAt?: string;
  images: ProductImage[];
}

export interface ProductWithCategory extends Product {
  category: {
    id: string;
    code: string;
    name: string;
    slug: string;
    status?: CatalogStatus;
  };
  _count?: {
    orderItems: number;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface CartProductSummary {
  id: string;
  skuCode: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  status: CatalogStatus;
  thumbnailUrl: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
}

export interface CartItemView {
  productId: string;
  quantity: number;
  lineTotal: number;
  isAvailable: boolean;
  exceedsStock: boolean;
  issueMessage: string | null;
  product: CartProductSummary;
}

export interface CartView {
  items: CartItemView[];
  subtotal: number;
  shippingFeePreview: number;
  freeShippingThreshold: number;
  totalPreview: number;
  totalQuantity: number;
  hasIssues: boolean;
}

export interface OrderItem {
  id: string;
  productId: string;
  productNameSnapshot: string;
  thumbnailSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
}

export interface Payment {
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transferReference: string | null;
  customerConfirmedAt: string | null;
  paidAt: string | null;
}

export interface BankTransferInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transferContent: string;
  amount: number;
}

export interface Order {
  id: string;
  orderCode: string;
  userId: string;
  recipientName: string;
  recipientPhone: string;
  shippingAddress: string;
  note: string | null;
  subtotalAmount: number;
  shippingFee: number;
  totalAmount: number;
  status: OrderStatus;
  cancelReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  payment: Payment;
  bankTransferInfo: BankTransferInfo | null;
}

export interface AdminOrder extends Order {
  user?: {
    id: string;
    email: string;
    fullName: string;
    phone: string;
  };
}

export interface AdminDashboardRecentOrder {
  id: string;
  orderCode: string;
  recipientName: string;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  payment: {
    method: PaymentMethod;
    status: PaymentStatus;
  } | null;
  user: {
    fullName: string;
    email: string;
  };
}

export interface AdminDashboardLowStockProduct {
  id: string;
  skuCode: string;
  name: string;
  stock: number;
  price: number;
  category: {
    id: string;
    name: string;
  };
  thumbnailUrl: string;
}

export interface AdminDashboardSummary {
  revenue: number;
  orders: {
    total: number;
    pending: number;
    confirmed: number;
    shipping: number;
    completed: number;
    cancelled: number;
  };
  products: {
    total: number;
    active: number;
    inactive: number;
    lowStockCount: number;
    lowStockThreshold: number;
  };
  categories: {
    total: number;
    active: number;
  };
  users: {
    total: number;
    active: number;
    locked: number;
    admins: number;
    customers: number;
  };
  recentOrders: AdminDashboardRecentOrder[];
  lowStockProducts: AdminDashboardLowStockProduct[];
}

export interface CheckoutPreview {
  items: Array<{
    productId: string;
    skuCode: string;
    name: string;
    slug: string;
    unitPrice: number;
    quantity: number;
    lineTotal: number;
    thumbnailUrl: string;
  }>;
  subtotalAmount: number;
  shippingFee: number;
  totalAmount: number;
  defaultRecipient: {
    recipientName: string;
    recipientPhone: string;
    shippingAddress: string;
  };
}
