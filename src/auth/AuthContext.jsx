import React, { createContext, useContext, useEffect, useState } from 'react';
import { getApiUrl } from '../config/api';

const AuthContext = createContext({ user: null, loading: true, login: async () => { }, logout: async () => { }, refresh: async () => { } });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showMultipleLoginModal, setShowMultipleLoginModal] = useState(false);

  async function refresh() {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    const token = localStorage.getItem('token');
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(getApiUrl('/api/auth/me'), { credentials: 'include', headers, signal: controller.signal });
      if (!res.ok) { setUser(null); return; }
      const data = await res.json().catch(() => ({}));
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      clearTimeout(timeoutId);
      setLoading(false);
    }
  }

  useEffect(() => {
    // Intercept fetch calls globally to handle session expiration (multiple logins) and attach Bearer token fallback
    const originalFetch = window.fetch;
    window.fetch = async (resource, config = {}) => {
      try {
        const isApiCall = typeof resource === 'string' && resource.startsWith('/api/') && !resource.startsWith('/api/ai/');
        const targetResource = isApiCall ? getApiUrl(resource) : resource;
        const token = localStorage.getItem('token');
        if (token) {
          config.headers = {
            ...config.headers,
            'Authorization': `Bearer ${token}`
          };
        }
        if (isApiCall && !config.credentials) {
          config.credentials = 'include';
        }
        const response = await originalFetch(targetResource, config);
        if (response.status === 401) {
          const clone = response.clone();
          try {
            const data = await clone.json();
            if (data && data.code === 'SESSION_EXPIRED') {
              localStorage.removeItem('token');
              setUser(null);
              // Call the logout endpoint to clear the cookie from the browser
              originalFetch(getApiUrl('/api/auth/logout'), { method: 'POST', credentials: 'include' }).catch(() => {});
              setShowMultipleLoginModal(true);
            }
          } catch (e) {
            // Ignore JSON parsing errors for non-JSON responses
          }
        }
        return response;
      } catch (err) {
        throw err;
      }
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  useEffect(() => { refresh(); }, []);

  async function login(email, password, turnstileToken) {
    const res = await fetch('/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ email, password, turnstileToken })
    });
    if (!res.ok) {
      let err = 'Invalid email or password';
      try {
        const text = await res.text();
        try {
          const j = JSON.parse(text);
          if (j?.error) err = j.error;
        } catch {
          if (text && text.length < 150) err = text;
        }
      } catch { }
      throw new Error(err);
    }
    const data = await res.json().catch(() => ({}));
    if (data && data.requiresOtp) {
      return data;
    }
    if (data && data.token) {
      localStorage.setItem('token', data.token);
    }
    await refresh();
    const token = localStorage.getItem('token');
    const headers = token ? { 'Authorization': `Bearer ${token}` } : {};
    const meRes = await fetch('/api/auth/me', { credentials: 'include', headers });
    if (meRes.ok) {
      const meData = await meRes.json().catch(() => ({}));
      if (meData.user) setUser(meData.user);
      return meData.user;
    }
    return data.user;
  }

  async function register(email, password) {
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      let err = 'Registration failed';
      try {
        const text = await res.text();
        try {
          const j = JSON.parse(text);
          if (j?.error) err = j.error;
        } catch {
          if (text && text.length < 150) err = text;
        }
      } catch { }
      throw new Error(err);
    }
    const data = await res.json().catch(() => ({}));
    if (data && data.token) {
      localStorage.setItem('token', data.token);
    }
    await refresh();
  }

  async function logout() {
    localStorage.removeItem('token');
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
      {showMultipleLoginModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-gray-100 transform scale-100 transition-all">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-3xl">⚠️</span>
              <h2 className="text-xl font-bold text-gray-900">Multiple login detected</h2>
            </div>
            <p className="text-gray-600 mb-6 leading-relaxed">
              You have been logged out because this account is now being used on another device.
            </p>
            <div className="flex justify-end">
              <button 
                onClick={() => {
                  setShowMultipleLoginModal(false);
                  window.location.href = '/login';
                }}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl shadow-md hover:shadow-lg transition-all"
              >
                Okay
              </button>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }


