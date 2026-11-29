"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

interface AdminAuthContextValue {
  token: string | null;
  email: string | null;
  expiresAt: string | null;
  isAuthenticated: boolean;
  statusLoading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  adminFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  // Token lives strictly in JS/React memory (never localStorage or sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const login = useCallback(async (inputEmail: string, password: string) => {
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inputEmail, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || "Sign in failed." };
      }
      setToken(data.token);
      setEmail(data.email);
      setExpiresAt(data.expiresAt ?? null);
      return { ok: true };
    } catch {
      return { ok: false, error: "Unable to reach the admin authentication server." };
    }
  }, []);

  const logout = useCallback(async () => {
    const activeToken = token;
    setToken(null);
    setEmail(null);
    setExpiresAt(null);
    if (activeToken) {
      try {
        await fetch("/api/admin/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      } catch {
        // Already cleared client state
      }
    }
  }, [token]);

  const adminFetch = useCallback(
    async (input: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      if (token) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      if (
        init?.body &&
        !(init.body instanceof FormData) &&
        !headers.has("Content-Type")
      ) {
        headers.set("Content-Type", "application/json");
      }
      const res = await fetch(input, {
        ...init,
        headers,
        cache: "no-store",
      });
      if (res.status === 401) {
        setToken(null);
        setEmail(null);
        setExpiresAt(null);
      }
      return res;
    },
    [token]
  );

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      token,
      email,
      expiresAt,
      isAuthenticated: Boolean(token),
      statusLoading: false,
      login,
      logout,
      adminFetch,
    }),
    [token, email, expiresAt, login, logout, adminFetch]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return ctx;
}
