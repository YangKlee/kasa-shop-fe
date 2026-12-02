import {
  ServiceError,
  type PublicUser,
  type User,
} from '../types';
import { hashPassword, verifyPassword } from '../utils/hash';
import {
  readCollection,
  readSession,
  STORAGE_KEYS,
  writeCollection,
  writeSession,
} from './storage';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^0\d{9,10}$/;

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

function validatePasswordStrength(password: string, field = 'password') {
  if (password.length < 8 || password.length > 64) {
    throw new ServiceError('Mật khẩu phải từ 8 đến 64 ký tự.', field);
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new ServiceError(
      'Mật khẩu phải chứa ít nhất 1 chữ cái và 1 chữ số.',
      field,
    );
  }
}

export interface RegisterInput {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
  phone: string;
}

export interface UpdateProfileInput {
  fullName: string;
  phone: string;
  defaultAddress?: string | null;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}

export function getCurrentUser(): PublicUser | null {
  const session = readSession();
  if (!session) return null;

  const users = readCollection<User[]>(STORAGE_KEYS.users, []);
  const user = users.find((u) => u.id === session.userId);
  if (!user) {
    writeSession(null);
    return null;
  }
  return toPublicUser(user);
}

export function register(input: RegisterInput): PublicUser {
  const email = input.email.trim().toLowerCase();
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();

  if (!EMAIL_REGEX.test(email) || email.length > 191) {
    throw new ServiceError('Địa chỉ email không hợp lệ.', 'email');
  }
  if (fullName.length < 2 || fullName.length > 100) {
    throw new ServiceError('Họ và tên phải từ 2 đến 100 ký tự.', 'fullName');
  }
  if (!PHONE_REGEX.test(phone)) {
    throw new ServiceError(
      'Số điện thoại không hợp lệ (10–11 chữ số, bắt đầu bằng 0).',
      'phone',
    );
  }
  validatePasswordStrength(input.password, 'password');
  if (input.password !== input.confirmPassword) {
    throw new ServiceError(
      'Xác nhận mật khẩu không khớp.',
      'confirmPassword',
    );
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, []);
  if (users.some((u) => u.email.toLowerCase() === email)) {
    throw new ServiceError('Email này đã được đăng ký.', 'email');
  }

  const now = new Date().toISOString();
  const newUser: User = {
    id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    email,
    passwordHash: hashPassword(input.password),
    fullName,
    phone,
    defaultAddress: null,
    createdAt: now,
    updatedAt: now,
  };

  users.push(newUser);
  writeCollection(STORAGE_KEYS.users, users);
  writeSession({ userId: newUser.id, loggedInAt: now });

  return toPublicUser(newUser);
}

export function login(emailRaw: string, password: string): PublicUser {
  const email = emailRaw.trim().toLowerCase();
  if (!EMAIL_REGEX.test(email) || !password) {
    throw new ServiceError('Email hoặc mật khẩu không chính xác.');
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, []);
  const found = users.find((u) => u.email.toLowerCase() === email);
  if (!found || !verifyPassword(password, found.passwordHash)) {
    throw new ServiceError('Email hoặc mật khẩu không chính xác.');
  }

  writeSession({
    userId: found.id,
    loggedInAt: new Date().toISOString(),
  });

  return toPublicUser(found);
}

export function logout(): void {
  writeSession(null);
}

export function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): PublicUser {
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();
  const defaultAddress = input.defaultAddress?.trim() || null;

  if (fullName.length < 2 || fullName.length > 100) {
    throw new ServiceError('Họ và tên phải từ 2 đến 100 ký tự.', 'fullName');
  }
  if (!PHONE_REGEX.test(phone)) {
    throw new ServiceError(
      'Số điện thoại không hợp lệ (10–11 chữ số, bắt đầu bằng 0).',
      'phone',
    );
  }
  if (defaultAddress && defaultAddress.length > 255) {
    throw new ServiceError(
      'Địa chỉ mặc định tối đa 255 ký tự.',
      'defaultAddress',
    );
  }

  const users = readCollection<User[]>(STORAGE_KEYS.users, []);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    throw new ServiceError('Không tìm thấy tài khoản.');
  }

  const updated: User = {
    ...users[idx],
    fullName,
    phone,
    defaultAddress,
    updatedAt: new Date().toISOString(),
  };

  users[idx] = updated;
  writeCollection(STORAGE_KEYS.users, users);

  return toPublicUser(updated);
}

export function changePassword(
  userId: string,
  input: ChangePasswordInput,
): void {
  const users = readCollection<User[]>(STORAGE_KEYS.users, []);
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) {
    throw new ServiceError('Không tìm thấy tài khoản.');
  }

  if (!verifyPassword(input.currentPassword, users[idx].passwordHash)) {
    throw new ServiceError(
      'Mật khẩu hiện tại không đúng.',
      'currentPassword',
    );
  }

  validatePasswordStrength(input.newPassword, 'newPassword');
  if (input.newPassword !== input.confirmNewPassword) {
    throw new ServiceError(
      'Xác nhận mật khẩu mới không khớp.',
      'confirmNewPassword',
    );
  }
  if (input.newPassword === input.currentPassword) {
    throw new ServiceError(
      'Mật khẩu mới phải khác mật khẩu hiện tại.',
      'newPassword',
    );
  }

  users[idx] = {
    ...users[idx],
    passwordHash: hashPassword(input.newPassword),
    updatedAt: new Date().toISOString(),
  };

  writeCollection(STORAGE_KEYS.users, users);
}
