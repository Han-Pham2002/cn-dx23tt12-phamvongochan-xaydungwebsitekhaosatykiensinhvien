import React, { createContext, useContext, useEffect, useState } from 'react';
import { APP_MODE, dataService } from '../services/dataService.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = dataService.onAuthChange((nextUser) => {
      setUser(nextUser);
      setLoading(false);
    });
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const logged = await dataService.login(email, password);
    setUser(logged);
    return logged;
  };

  const quickLogin = async (email) => {
    const logged = await dataService.quickLogin(email);
    setUser(logged);
    return logged;
  };

  const register = async (form) => {
    const created = await dataService.register(form);
    setUser(created);
    return created;
  };

  const logout = async () => {
    await dataService.logout();
    setUser(null);
  };

  const value = {
    user,
    loading,
    mode: APP_MODE,
    isAdmin: user?.role === 'admin',
    login,
    quickLogin,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được sử dụng bên trong AuthProvider.');
  return ctx;
}
