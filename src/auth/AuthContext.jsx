import React, { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext({ user: null, loading: true, login: async () => { }, logout: async () => { }, refresh: async () => { } });

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const res = await fetch('/api/auth/me', { credentials: 'include' });
      if (!res.ok) { setUser(null); return; }
      const data = await res.json().catch(() => ({}));
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // Intercept fetch calls globally to handle session expiration (multiple logins)
    const originalFetch = window.fetch;
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        if (response.status === 401) {
          const clone = response.clone();
          try {
            const data = await clone.json();
            if (data && data.code === 'SESSION_EXPIRED') {
              setUser(null);
              alert("⚠️ Multiple login detected. You have been logged out.");
              window.location.href = '/login';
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
      let err = 'Login failed';
      try { const j = await res.json(); if (j?.error) err = j.error; } catch { }
      throw new Error(err);
    }
    const data = await res.json().catch(() => ({}));
    if (data && data.requiresOtp) {
      return data;
    }
    await refresh();
    // Return the user object (we need to fetch it or get it from state, but state update is async)
    // Let's manually fetch 'me' here to be sure and return it
    const meRes = await fetch('/api/auth/me', { credentials: 'include' });
    const meData = await meRes.json();
    return meData.user;
  }

  async function register(email, password) {
    const res = await fetch('/api/auth/register', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ email, password })
    });
    if (!res.ok) {
      let err = 'Register failed';
      try { const j = await res.json(); if (j?.error) err = j.error; } catch { }
      throw new Error(err);
    }
    await refresh();
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }


