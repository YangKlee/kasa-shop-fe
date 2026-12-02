import type { PublicUser } from '../types';
import {
  apiRequest,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from './api';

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

interface AuthSessionPayload {
  user: PublicUser;
  accessToken: string;
  refreshToken: string;
}

interface TokenPairPayload {
  accessToken: string;
  refreshToken: string;
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const { accessToken, refreshToken } = getStoredTokens();
  if (!accessToken && !refreshToken) {
    return null;
  }

  try {
    const res = await apiRequest<PublicUser>('/users/me', { auth: true });
    return res.data;
  } catch {
    clearStoredTokens();
    return null;
  }
}

export async function register(input: RegisterInput): Promise<PublicUser> {
  const res = await apiRequest<AuthSessionPayload>('/auth/register', {
    method: 'POST',
    auth: false,
    body: JSON.stringify(input),
  });
  setStoredTokens(res.data.accessToken, res.data.refreshToken);
  return res.data.user;
}

export async function login(
  email: string,
  password: string,
): Promise<PublicUser> {
  const res = await apiRequest<AuthSessionPayload>('/auth/login', {
    method: 'POST',
    auth: false,
    body: JSON.stringify({ email, password }),
  });
  setStoredTokens(res.data.accessToken, res.data.refreshToken);
  return res.data.user;
}

export async function logout(): Promise<void> {
  const { refreshToken } = getStoredTokens();
  try {
    if (refreshToken) {
      await apiRequest<null>('/auth/logout', {
        method: 'POST',
        auth: false,
        body: JSON.stringify({ refreshToken }),
      });
    }
  } catch {
    // Always clear client tokens even if server revocation fails
  } finally {
    clearStoredTokens();
  }
}

export async function updateProfile(
  input: UpdateProfileInput,
): Promise<PublicUser> {
  const res = await apiRequest<PublicUser>('/users/me', {
    method: 'PATCH',
    body: JSON.stringify({
      fullName: input.fullName,
      phone: input.phone,
      defaultAddress: input.defaultAddress ?? null,
    }),
  });
  return res.data;
}

export async function changePassword(
  input: ChangePasswordInput,
): Promise<void> {
  const res = await apiRequest<TokenPairPayload>('/users/me/password', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  if (res.data?.accessToken && res.data?.refreshToken) {
    setStoredTokens(res.data.accessToken, res.data.refreshToken);
  }
}
