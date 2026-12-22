import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';
import type { User } from '../types';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (email: string, password: string, expectedRole?: 'student' | 'admin') => Promise<User>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    department?: string;
    semester?: string;
  }) => Promise<User>;
  bootstrapAdmin: (payload: { name: string; email: string; password: string }) => Promise<User>;
  loginDemoStudent: () => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateProfile: (payload: {
    name: string;
    bio?: string;
    department?: string;
    semester?: string;
  }) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const applySession = useCallback((nextToken: string, nextUser: User) => {
    setAuthToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const login = useCallback(
    async (email: string, password: string, expectedRole?: 'student' | 'admin') => {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, expectedRole }),
      });
      applySession(data.token, data.user);
      return data.user;
    },
    [applySession]
  );

  const register = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      department?: string;
      semester?: string;
    }) => {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      applySession(data.token, data.user);
      return data.user;
    },
    [applySession]
  );

  const bootstrapAdmin = useCallback(
    async (payload: { name: string; email: string; password: string }) => {
      const data = await apiRequest<{ token: string; user: User }>('/api/auth/bootstrap-admin', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      applySession(data.token, data.user);
      return data.user;
    },
    [applySession]
  );

  const loginDemoStudent = useCallback(async () => {
    const data = await apiRequest<{ token: string; user: User }>('/api/auth/demo-student', {
      method: 'POST',
    });
    applySession(data.token, data.user);
    return data.user;
  }, [applySession]);

  const logout = useCallback(() => {
    setAuthToken(null);
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const data = await apiRequest<{ user: User }>('/api/auth/me');
    setUser(data.user);
  }, [token]);

  const updateProfile = useCallback(
    async (payload: { name: string; bio?: string; department?: string; semester?: string }) => {
      const data = await apiRequest<{ user: User }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setUser(data.user);
      return data.user;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        login,
        register,
        bootstrapAdmin,
        loginDemoStudent,
        logout,
        refreshUser,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
