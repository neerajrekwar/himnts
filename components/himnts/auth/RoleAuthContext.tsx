"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { PublicRoleAccount, UserRole } from "@/lib/admin-types";

interface RoleAuthContextValue {
  token: string | null;
  user: PublicRoleAccount | null;
  expiresAt: string | null;
  authLoading: boolean;
  isAuthenticated: boolean;
  loginWithRole: (
    expectedRole: UserRole,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; user?: PublicRoleAccount; error?: string }>;
  registerUser: (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
  }) => Promise<{ ok: boolean; user?: PublicRoleAccount; error?: string }>;
  logout: () => Promise<void>;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  updateSessionUser: (nextUser: PublicRoleAccount, nextToken?: string) => void;
}

const RoleAuthContext = createContext<RoleAuthContextValue | null>(null);

export function RoleAuthProvider({ children }: { children: React.ReactNode }) {
  // Bearer token lives in memory; HttpOnly session cookie restores user/worker sessions across reloads
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicRoleAccount | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/role/status?role=any", {
      cache: "no-store",
      credentials: "same-origin",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.authenticated && data.user) {
          setUser(data.user as PublicRoleAccount);
          setExpiresAt(data.expiresAt ?? null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loginWithRole = useCallback(
    async (expectedRole: UserRole, email: string, password: string) => {
      try {
        const res = await fetch("/api/auth/role/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ expectedRole, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Sign in failed." };
        }
        setToken(data.token ?? null);
        setUser(data.user);
        setExpiresAt(data.expiresAt ?? null);
        return { ok: true, user: data.user as PublicRoleAccount };
      } catch {
        return {
          ok: false,
          error: "Unable to reach the authentication server.",
        };
      }
    },
    []
  );

  const registerUser = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      phone: string;
    }) => {
      try {
        const res = await fetch("/api/auth/role/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Registration failed." };
        }
        setToken(data.token ?? null);
        setUser(data.user);
        setExpiresAt(data.expiresAt ?? null);
        return { ok: true, user: data.user as PublicRoleAccount };
      } catch {
        return {
          ok: false,
          error: "Unable to complete account registration.",
        };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    const activeToken = token;
    setToken(null);
    setUser(null);
    setExpiresAt(null);
    try {
      await fetch("/api/auth/role/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: activeToken
          ? { Authorization: `Bearer ${activeToken}` }
          : undefined,
      });
    } catch {
      // Client state already cleared
    }
  }, [token]);

  const authFetch = useCallback(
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
        credentials: "same-origin",
        cache: "no-store",
      });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
        setExpiresAt(null);
      }
      return res;
    },
    [token]
  );

  const updateSessionUser = useCallback(
    (nextUser: PublicRoleAccount, nextToken?: string) => {
      setUser(nextUser);
      if (nextToken) {
        setToken(nextToken);
      }
    },
    []
  );

  const value = useMemo<RoleAuthContextValue>(
    () => ({
      token,
      user,
      expiresAt,
      authLoading,
      isAuthenticated: Boolean(user),
      loginWithRole,
      registerUser,
      logout,
      authFetch,
      updateSessionUser,
    }),
    [
      token,
      user,
      expiresAt,
      authLoading,
      loginWithRole,
      registerUser,
      logout,
      authFetch,
      updateSessionUser,
    ]
  );

  return (
    <RoleAuthContext.Provider value={value}>
      {children}
    </RoleAuthContext.Provider>
  );
}

export function useRoleAuth() {
  const ctx = useContext(RoleAuthContext);
  if (!ctx) {
    throw new Error("useRoleAuth must be used inside RoleAuthProvider");
  }
  return ctx;
}
