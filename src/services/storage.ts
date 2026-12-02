import seedCategories from '../data/categories.json';
import seedOrders from '../data/orders.json';
import seedProducts from '../data/products.json';
import seedUsers from '../data/users.json';
import type {
  Category,
  Order,
  Product,
  Session,
  StoredCartItem,
  User,
} from '../types';

export const SCHEMA_VERSION = '1';

export const STORAGE_KEYS = {
  schemaVersion: 'kasa_shop_v1_schema_version',
  categories: 'kasa_shop_v1_categories',
  products: 'kasa_shop_v1_products',
  users: 'kasa_shop_v1_users',
  orders: 'kasa_shop_v1_orders',
  carts: 'kasa_shop_v1_carts',
  guestCart: 'kasa_shop_v1_guest_cart',
  session: 'kasa_shop_v1_session',
} as const;

export type UserCartsMap = Record<string, StoredCartItem[]>;

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function isValidArrayKey(key: string): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return false;
    return Array.isArray(JSON.parse(raw));
  } catch {
    return false;
  }
}

function isValidObjectKey(key: string): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

function seedAllCollections() {
  window.localStorage.setItem(STORAGE_KEYS.schemaVersion, SCHEMA_VERSION);
  window.localStorage.setItem(
    STORAGE_KEYS.categories,
    JSON.stringify(cloneData(seedCategories as Category[])),
  );
  window.localStorage.setItem(
    STORAGE_KEYS.products,
    JSON.stringify(cloneData(seedProducts as Product[])),
  );
  window.localStorage.setItem(
    STORAGE_KEYS.users,
    JSON.stringify(cloneData(seedUsers as User[])),
  );
  window.localStorage.setItem(
    STORAGE_KEYS.orders,
    JSON.stringify(cloneData(seedOrders as Order[])),
  );
  window.localStorage.setItem(STORAGE_KEYS.carts, JSON.stringify({}));
  window.localStorage.setItem(STORAGE_KEYS.guestCart, JSON.stringify([]));
  window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(null));
}

export function ensureSeeded(): void {
  const version = window.localStorage.getItem(STORAGE_KEYS.schemaVersion);
  const valid =
    version === SCHEMA_VERSION &&
    isValidArrayKey(STORAGE_KEYS.categories) &&
    isValidArrayKey(STORAGE_KEYS.products) &&
    isValidArrayKey(STORAGE_KEYS.users) &&
    isValidArrayKey(STORAGE_KEYS.orders) &&
    isValidObjectKey(STORAGE_KEYS.carts) &&
    isValidArrayKey(STORAGE_KEYS.guestCart);

  if (!valid) {
    seedAllCollections();
  }
}

export function readCollection<T>(key: string, fallback: T): T {
  ensureSeeded();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return cloneData(fallback);
    return JSON.parse(raw) as T;
  } catch {
    return cloneData(fallback);
  }
}

export function writeCollection<T>(key: string, value: T): void {
  ensureSeeded();
  window.localStorage.setItem(key, JSON.stringify(cloneData(value)));
}

export function readSession(): Session | null {
  ensureSeeded();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.session);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Session | null;
    if (!parsed || typeof parsed.userId !== 'string') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(session: Session | null): void {
  ensureSeeded();
  window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
}

export function resetDemoData(): void {
  for (const key of Object.values(STORAGE_KEYS)) {
    window.localStorage.removeItem(key);
  }
  seedAllCollections();
}
