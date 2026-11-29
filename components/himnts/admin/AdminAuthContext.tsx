"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

interface AdminSessionStatus {
  needsSetup: boolean;
  envConfigured: boolean;
  suggestedEmail: string;
}

interface AdminAuthContextValue {
  token: string | null;
  email: string | null;
  expiresAt: string | null;
  isAuthenticated: boolean;
  statusLoading: boolean;
  needsSetup: boolean;
  envConfigured: boolean;
  suggestedEmail: string;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  setupFirstAdmin: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  adminFetch: (input: string, init?: RequestInit) => Promise<Response>;
  refreshStatus: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  // Token lives strictly in JS/React memory (never localStorage or sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [sessionStatus, setSessionStatus] = useState<AdminSessionStatus>({
    needsSetup: false,
    envConfigured: false,
    suggestedEmail: "admin@himnts.in",
  });

  const refreshStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/auth/session", {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        setSessionStatus({
          needsSetup: Boolean(data.needsSetup),
          envConfigured: Boolean(data.envConfigured),
          suggestedEmail:
            typeof data.suggestedEmail === "string"
              ? data.suggestedEmail
              : "admin@himnts.in",
        });
      }
    } catch {
      // Network error handled silently; form still allows retry
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/auth/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setSessionStatus({
          needsSetup: Boolean(data.needsSetup),
          envConfigured: Boolean(data.envConfigured),
          suggestedEmail:
            typeof data.suggestedEmail === "string"
              ? data.suggestedEmail
              : "admin@himnts.in",
        });
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
      setSessionStatus((prev) => ({ ...prev, needsSetup: false }));
      return { ok: true };
    } catch {
      return { ok: false, error: "Unable to reach the admin authentication server." };
    }
  }, []);

  const setupFirstAdmin = useCallback(
    async (inputEmail: string, password: string) => {
      try {
        const res = await fetch("/api/admin/auth/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: inputEmail, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Setup failed." };
        }
        setToken(data.token);
        setEmail(data.email);
        setExpiresAt(data.expiresAt ?? null);
        setSessionStatus((prev) => ({
          ...prev,
          needsSetup: false,
          suggestedEmail: data.email,
        }));
        return { ok: true };
      } catch {
        return { ok: false, error: "Unable to complete first-run setup." };
      }
    },
    []
  );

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
      if (init?.body && !headers.has("Content-Type")) {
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
      statusLoading,
      needsSetup: sessionStatus.needsSetup,
      envConfigured: sessionStatus.envConfigured,
      suggestedEmail: sessionStatus.suggestedEmail,
      login,
      setupFirstAdmin,
      logout,
      adminFetch,
      refreshStatus,
    }),
    [
      token,
      email,
      expiresAt,
      statusLoading,
      sessionStatus,
      login,
      setupFirstAdmin,
      logout,
      adminFetch,
      refreshStatus,
    ]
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
