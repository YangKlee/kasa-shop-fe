import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import * as authService from '../services/authService';
import type { PublicUser } from '../types';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<PublicUser>;
  register: (input: authService.RegisterInput) => Promise<PublicUser>;
  logout: () => Promise<void>;
  updateProfile: (input: authService.UpdateProfileInput) => Promise<PublicUser>;
  changePassword: (input: authService.ChangePasswordInput) => Promise<void>;
  refreshUser: () => Promise<PublicUser | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const current = await authService.getCurrentUser();
    setUser(current);
    return current;
  }, []);

  useEffect(() => {
    let active = true;
    authService
      .getCurrentUser()
      .then((current) => {
        if (active) setUser(current);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const logged = await authService.login(email, password);
    setUser(logged);
    return logged;
  }, []);

  const register = useCallback(async (input: authService.RegisterInput) => {
    const created = await authService.register(input);
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    async (input: authService.UpdateProfileInput) => {
      const updated = await authService.updateProfile(input);
      setUser(updated);
      return updated;
    },
    [],
  );

  const changePassword = useCallback(
    async (input: authService.ChangePasswordInput) => {
      await authService.changePassword(input);
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
