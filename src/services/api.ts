import { API_BASE } from '../utils/format';

const ACCESS_TOKEN_KEY = 'kasa_access_token';
const REFRESH_TOKEN_KEY = 'kasa_refresh_token';

export class ApiError extends Error {
  status: number;
  errors?: Array<{ field: string; message: string }>;

  constructor(
    status: number,
    message: string,
    errors?: Array<{ field: string; message: string }>,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredTokens() {
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken: string) {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearStoredTokens() {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) {
        clearStoredTokens();
        return null;
      }
      const json = await res.json();
      const nextAccess = json?.data?.accessToken as string | undefined;
      const nextRefresh = json?.data?.refreshToken as string | undefined;
      if (!nextAccess || !nextRefresh) {
        clearStoredTokens();
        return null;
      }
      setStoredTokens(nextAccess, nextRefresh);
      return nextAccess;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean; _retried?: boolean } = {},
): Promise<{ message: string; data: T }> {
  const { auth = true, _retried = false, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (
    rest.body &&
    !(rest.body instanceof FormData) &&
    !reqHeaders.has('Content-Type')
  ) {
    reqHeaders.set('Content-Type', 'application/json');
  }

  if (auth) {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      reqHeaders.set('Authorization', `Bearer ${accessToken}`);
    }
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: reqHeaders,
    });
  } catch {
    throw new ApiError(
      0,
      'Không thể kết nối tới máy chủ Kasa Shop. Vui lòng kiểm tra Backend API.',
    );
  }

  if (res.status === 401 && auth && !_retried) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return apiRequest<T>(path, { ...options, _retried: true });
    }
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw new ApiError(
      res.status,
      payload?.message ?? 'Yêu cầu tới máy chủ Kasa Shop thất bại.',
      payload?.errors,
    );
  }

  return {
    message: payload.message as string,
    data: payload.data as T,
  };
}

export async function apiUpload<T>(
  path: string,
  formData: FormData,
): Promise<{ message: string; data: T }> {
  return apiRequest<T>(path, {
    method: 'POST',
    body: formData,
    auth: true,
  });
}
