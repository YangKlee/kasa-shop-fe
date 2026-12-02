import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import * as authService from '../services/authService';
import * as storage from '../services/storage';
import type { PublicUser } from '../types';
import { useToast } from './ToastContext';

interface AuthContextValue {
  user: PublicUser | null;
  loading: boolean;
  dataVersion: number;
  login: (email: string, password: string) => PublicUser;
  register: (input: authService.RegisterInput) => PublicUser;
  logout: () => void;
  updateProfile: (input: authService.UpdateProfileInput) => PublicUser;
  changePassword: (input: authService.ChangePasswordInput) => void;
  resetDemoData: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    storage.ensureSeeded();
    setUser(authService.getCurrentUser());
    setLoading(false);
  }, []);

  const login = useCallback((email: string, password: string) => {
    const logged = authService.login(email, password);
    setUser(logged);
    return logged;
  }, []);

  const register = useCallback((input: authService.RegisterInput) => {
    const created = authService.register(input);
    setUser(created);
    return created;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const updateProfile = useCallback(
    (input: authService.UpdateProfileInput) => {
      if (!user) throw new Error('Vui lòng đăng nhập.');
      const updated = authService.updateProfile(user.id, input);
      setUser(updated);
      return updated;
    },
    [user],
  );

  const changePassword = useCallback(
    (input: authService.ChangePasswordInput) => {
      if (!user) throw new Error('Vui lòng đăng nhập.');
      authService.changePassword(user.id, input);
    },
    [user],
  );

  const resetDemoData = useCallback(() => {
    storage.resetDemoData();
    setUser(null);
    setDataVersion((v) => v + 1);
    showToast('Đã khôi phục toàn bộ dữ liệu mẫu Kasa Shop.', 'success');
  }, [showToast]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        dataVersion,
        login,
        register,
        logout,
        updateProfile,
        changePassword,
        resetDemoData,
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
