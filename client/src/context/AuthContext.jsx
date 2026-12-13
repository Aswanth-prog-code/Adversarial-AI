import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api.js';
import { clearSession, readSession, replaceSession, saveSession } from '../services/authStorage.js';

const AuthContext = createContext(null);
let sessionRestoration;

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  const clearAuth = useCallback((message = '') => {
    clearSession();
    setUser(null);
    setAuthError(message);
  }, []);

  useEffect(() => {
    let active = true;
    if (!sessionRestoration) {
      sessionRestoration = restoreSavedSession().finally(() => { sessionRestoration = null; });
    }
    sessionRestoration.then(restoredUser => {
      if (active) setUser(restoredUser);
    }).catch(error => {
      if (active) setAuthError(getErrorMessage(error));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      clearAuth('Your session expired. Please sign in again.');
    }
    window.addEventListener('adversa:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('adversa:unauthorized', handleUnauthorized);
  }, [clearAuth]);

  const login = useCallback(async (email, password, rememberMe) => {
    const { data } = await api.post('/auth/login', { email, password });
    saveSession(data.session, rememberMe);
    setUser(data.user);
    setAuthError('');
    return data;
  }, []);

  const register = useCallback(async credentials => {
    const { data } = await api.post('/auth/register', credentials);
    if (data.session) {
      saveSession(data.session, false);
      setUser(data.user);
    }
    setAuthError('');
    return data;
  }, []);

  const completePasswordReset = useCallback(async credentials => {
    const { data } = await api.post('/auth/reset-password', credentials);
    saveSession(data.session, false);
    setUser(data.user);
    setAuthError('');
    return data;
  }, []);

  const logout = useCallback(async () => {
    const session = readSession();
    let logoutError;
    try {
      if (session?.access_token) {
        await api.post('/auth/logout', { refresh_token: session.refresh_token });
      }
    } catch (error) {
      logoutError = getErrorMessage(error);
    } finally {
      clearAuth();
    }
    return logoutError;
  }, [clearAuth]);

  const value = useMemo(() => ({
    user, loading, authError, login, register, logout, completePasswordReset, clearAuth
  }), [user, loading, authError, login, register, logout, completePasswordReset, clearAuth]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

async function restoreSavedSession() {
  const stored = readSession();
  if (!stored?.access_token) return null;
  try {
    const { data } = await api.get('/auth/session', {
      headers: { Authorization: `Bearer ${stored.access_token}` }
    });
    return data.user;
  } catch (sessionError) {
    if (sessionError.response?.status !== 401 || !stored.refresh_token) {
      if (sessionError.response?.status === 401) clearSession();
      throw sessionError;
    }
    try {
      const { data } = await api.post('/auth/refresh', { refresh_token: stored.refresh_token });
      replaceSession(data.session);
      return data.user;
    } catch (refreshError) {
      if ([400, 401].includes(refreshError.response?.status)) clearSession();
      throw refreshError;
    }
  }
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
