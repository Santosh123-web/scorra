import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import api from '../utils/api';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [accounts, setAccounts] = useState([]); // [{user, accessToken, refreshToken}]
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);

  const user = accounts.find(a => a.user?.id === activeId)?.user || null;

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem('scorra_accounts') || '[]');
    const active = localStorage.getItem('scorra_active');
    setAccounts(stored);
    setActiveId(active || stored[0]?.user?.id || null);
    setLoading(false);
  }, []);

  const persist = (accs, id) => {
    localStorage.setItem('scorra_accounts', JSON.stringify(accs));
    localStorage.setItem('scorra_active', id || '');
  };

  const saveSession = (user, accessToken, refreshToken) => {
    const newAccount = { user, accessToken, refreshToken };
    const updated = [...accounts.filter(a => a.user?.id !== user.id), newAccount];
    setAccounts(updated);
    setActiveId(user.id);
    persist(updated, user.id);
    return newAccount;
  };

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    if (data.user && data.accessToken) saveSession(data.user, data.accessToken, data.refreshToken);
    return data;
  };

  const register = async (userData) => {
    // Registration now requires OTP verification; do not save session yet
    const { data } = await api.post('/auth/register', userData);
    return data;
  };

  const verifyEmail = async (email, otp) => {
    const { data } = await api.post('/auth/verify-otp', { email, otp });
    if (data.user && data.accessToken) saveSession(data.user, data.accessToken, data.refreshToken);
    return data;
  };

  const logout = useCallback(async (targetId = null) => {
    const id = targetId || activeId;
    try {
      const acc = accounts.find(a => a.user?.id === id);
      if (acc) await api.post('/auth/logout', { refreshToken: acc.refreshToken }).catch(() => {});
    } catch {}
    const updated = accounts.filter(a => a.user?.id !== id);
    setAccounts(updated);
    const newActive = updated[0]?.user?.id || null;
    setActiveId(newActive);
    persist(updated, newActive);
  }, [accounts, activeId]);

  const switchAccount = (userId) => {
    setActiveId(userId);
    localStorage.setItem('scorra_active', userId);
  };

  const updateUser = (updatedUser) => {
    const updated = accounts.map(a =>
      a.user?.id === activeId ? { ...a, user: { ...a.user, ...updatedUser } } : a
    );
    setAccounts(updated);
    persist(updated, activeId);
  };

  return (
    <AuthContext.Provider value={{
      user, accounts, activeId, loading,
      login, register, verifyEmail, logout, switchAccount, updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
