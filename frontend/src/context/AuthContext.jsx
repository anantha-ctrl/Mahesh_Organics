import { createContext, useContext, useEffect, useState } from 'react';
import api, { isTokenExpired } from '../api/client';

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    // Only treat the session as authenticated if BOTH a token and a user exist.
    // (Prevents a "logged in with no token" state that cascades into 401s.)
    if (!localStorage.getItem('cf_token')) {
      localStorage.removeItem('cf_user');
      return null;
    }
    try { return JSON.parse(localStorage.getItem('cf_user')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  // Re-validate with the server and adopt the FRESH token it returns (sliding
  // session). Keeps an active user logged in indefinitely; only a server 401
  // (token truly dead) ends the session.
  const syncSession = () => {
    const token = localStorage.getItem('cf_token');
    if (!token || isTokenExpired()) return Promise.resolve();
    return api.get('/api/auth/me')
      .then((res) => {
        const payload = res.data?.data || res.data;
        if (payload) {
          const user = payload.user || payload;
          const freshToken = payload.token || token;
          if (user && user.id) {
            persist(freshToken, user);
          }
        }
      })
      .catch((err) => {
        if (err?.response?.status === 401) logout();
      });
  };

  useEffect(() => {
    const token = localStorage.getItem('cf_token');
    if (!token) { setLoading(false); return; }
    if (isTokenExpired()) { logout(); setLoading(false); return; }

    syncSession().finally(() => setLoading(false));

    const interval = setInterval(syncSession, 30 * 60 * 1000); // every 30 min
    const onFocus = () => syncSession();
    window.addEventListener('focus', onFocus);

    const onForcedLogout = () => logout();
    window.addEventListener('cf:logout', onForcedLogout);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('cf:logout', onForcedLogout);
    };
  }, []);

  const persist = (token, userData) => {
    if (token) localStorage.setItem('cf_token', token);
    if (userData) localStorage.setItem('cf_user', JSON.stringify(userData));
    setUser(userData);
  };

  const login = async (email, password) => {
    try {
      const res = await api.post('/api/auth/login', { email, password });
      const payload = res?.data?.data || res?.data;
      if (!payload || typeof payload !== 'object' || !payload.token || !payload.user) {
        throw new Error(res?.data?.message || 'Login failed. Invalid response from server.');
      }
      persist(payload.token, payload.user);
      return payload.user;
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Login failed. Please check your credentials.';
      const customError = new Error(message);
      customError.errors = err.response?.data?.errors || err.errors;
      throw customError;
    }
  };

  const loginWithGoogle = async (accessToken) => {
    try {
      const res = await api.post('/api/auth/google', { access_token: accessToken });
      const payload = res?.data?.data || res?.data;
      if (!payload || typeof payload !== 'object' || !payload.token || !payload.user) {
        throw new Error(res?.data?.message || 'Google login failed.');
      }
      persist(payload.token, payload.user);
      return payload.user;
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Google login failed.';
      throw new Error(message);
    }
  };

  const register = (payload) => api.post('/api/auth/register', payload).then((r) => r.data);

  const verifyOtp = async (email, otp) => {
    try {
      const res = await api.post('/api/auth/verify-otp', { email, otp });
      const payload = res?.data?.data || res?.data;
      if (!payload || typeof payload !== 'object' || !payload.token || !payload.user) {
        throw new Error(res?.data?.message || 'OTP verification failed.');
      }
      persist(payload.token, payload.user);
      return payload.user;
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'OTP verification failed.';
      throw new Error(message);
    }
  };

  const logout = () => {
    localStorage.removeItem('cf_token');
    localStorage.removeItem('cf_user');
    setUser(null);
  };

  const updateUser = (patch) => {
    setUser((u) => {
      const next = { ...u, ...patch };
      localStorage.setItem('cf_user', JSON.stringify(next));
      return next;
    });
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, loginWithGoogle, register, verifyOtp, logout, updateUser, isAdmin: user?.role === 'admin' }}
    >
      {children}
    </AuthContext.Provider>
  );
}
