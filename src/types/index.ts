export type UserRole = 'admin' | 'customer';
export type UserStatus = 'ACTIVE' | 'LOCKED';
export type CatalogStatus = 'ACTIVE' | 'INACTIVE';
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

export interface User {
  id: number;
  email: string;
  fullName: string;
  phone: string;
  defaultAddress: string | null;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt?: string;
  orderCount?: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  status: CatalogStatus;
  activeProductCount?: number;
  productCount?: number;
}

export interface ProductImage {
  id?: number;
  imageUrl: string;
  isThumbnail: boolean;
  sortOrder: number;
}

export interface Product {
  id: number;
  categoryId: number;
  skuCode: string;
  name: string;
  slug: string;
  price: number;
  stock: number;
  description: string;
  color: string;
  canopyMaterial: string;
  frameMaterial: string;
  dimensions: string;
  weightGrams: number;
  status: CatalogStatus;
  createdAt?: string;
  category: {
    id: number;
    name: string;
    slug: string;
    status?: CatalogStatus;
  };
  images: ProductImage[];
  orderItemCount?: number;
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface CartItem {
  id: number;
  productId: number;
  quantity: number;
  lineTotal: number;
  isAvailable: boolean;
  exceedsStock: boolean;
  issueMessage: string | null;
  product: {
    id: number;
    skuCode: string;
    name: string;
    slug: string;
    price: number;
    stock: number;
    status: CatalogStatus;
    thumbnailUrl: string;
    category: {
      id: number;
      name: string;
      slug: string;
    };
  };
}

export interface Cart {
  id: number | null;
  items: CartItem[];
  subtotal: number;
  shippingFeePreview: number;
  freeShippingThreshold: number;
  totalPreview: number;
  totalQuantity: number;
  hasIssues: boolean;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  productNameSnapshot: string;
  thumbnailSnapshot: string;
  unitPriceSnapshot: number;
  quantity: number;
  lineTotal: number;
}

export interface Payment {
  id: number;
  orderId: number;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transferReference: string | null;
  adminNote: string | null;
  customerConfirmedAt: string | null;
  paidAt: string | null;
}

export interface BankTransferInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transferContent: string;
  amount: number;
  qrUrl: string;
}

export interface Order {
  id: number;
  orderCode: string;
  userId: number;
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
  payment: Payment | null;
  user?: {
    id: number;
    email: string;
    fullName: string;
    phone: string;
  };
}

export interface OrderPreview {
  items: Array<{
    productId: number;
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
