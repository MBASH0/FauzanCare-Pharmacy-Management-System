import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { api } from '../services/api';

const DEFAULT_SUPER_USER: User = {
  id: 'usr_admin_01',
  fullName: 'Dr. Fauzan (PharmD)',
  username: 'admin',
  email: 'fauzan@medicare.local',
  role: 'ADMIN',
  phone: '+234 802 123 4567',
  status: 'ACTIVE',
  createdAt: '2026-01-10T08:00:00.000Z',
  lastLogin: '2026-08-24T04:40:00.000Z',
};

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (username: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  hasRole: (roles?: Role[]) => boolean;
  quickSwitchRole: (role: Role) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User>(DEFAULT_SUPER_USER);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('medicare_token') || 'open_access_token');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('medicare_token');
      if (storedToken) {
        const res = await api.getMe();
        if (res.success && res.data) {
          setUser(res.data);
        }
      }
    };

    initAuth();
  }, []);

  const login = async (username: string, password = 'Admin@123') => {
    setIsLoading(true);
    const res = await api.login({ username, password });
    setIsLoading(false);

    if (res.success && res.data) {
      localStorage.setItem('medicare_token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      return { success: true };
    }

    return { success: false, error: res.error || 'Login failed' };
  };

  const logout = () => {
    localStorage.removeItem('medicare_token');
    // Keep open access by resetting to default super administrator
    setUser(DEFAULT_SUPER_USER);
    setToken('open_access_token');
  };

  // Open access on all users: always grants permission for all features
  const hasRole = (_roles?: Role[]): boolean => {
    return true;
  };

  const quickSwitchRole = async (role: Role) => {
    const roleUsernameMap: Record<Role, string> = {
      ADMIN: 'admin',
      MANAGER: 'manager',
      PHARMACIST: 'pharmacist',
      CASHIER: 'cashier',
      INVENTORY_MANAGER: 'inventory',
    };
    await login(roleUsernameMap[role]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAuthenticated: true,
        login,
        logout,
        hasRole,
        quickSwitchRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
