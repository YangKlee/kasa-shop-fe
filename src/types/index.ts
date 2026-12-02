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
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  phone: string;
  defaultAddress: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export interface Session {
  userId: string;
  loggedInAt: string;
}

export interface Category {
  id: string;
  code: string;
  name: string;
  slug: string;
  description: string;
  status: CatalogStatus;
}

export interface CategoryWithCount extends Category {
  activeProductCount: number;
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
  color: string;
  canopyMaterial: string;
  frameMaterial: string;
  dimensions: string;
  weightGrams: number;
  status: CatalogStatus;
  createdAt: string;
  images: ProductImage[];
}

export interface ProductWithCategory extends Product {
  category: {
    id: string;
    code: string;
    name: string;
    slug: string;
  };
}

export interface Pagination {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}

export interface StoredCartItem {
  productId: string;
  quantity: number;
  addedAt: string;
}

export interface CartItemView {
  productId: string;
  quantity: number;
  lineTotal: number;
  isAvailable: boolean;
  exceedsStock: boolean;
  issueMessage: string | null;
  product: {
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
  };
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
}

export interface BankTransferInfo {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transferContent: string;
  amount: number;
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

export class ServiceError extends Error {
  public readonly field?: string;

  constructor(message: string, field?: string) {
    super(message);
    this.name = 'ServiceError';
    this.field = field;
  }
}
