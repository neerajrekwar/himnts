"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import type { PublicRoleAccount, UserRole } from "@/lib/admin-types";

interface RoleAuthContextValue {
  token: string | null;
  user: PublicRoleAccount | null;
  expiresAt: string | null;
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
    phone?: string;
  }) => Promise<{ ok: boolean; user?: PublicRoleAccount; error?: string }>;
  logout: () => Promise<void>;
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
}

const RoleAuthContext = createContext<RoleAuthContextValue | null>(null);

export function RoleAuthProvider({ children }: { children: React.ReactNode }) {
  // Bearer token is stored strictly in JS/React memory (never localStorage or sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicRoleAccount | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  const loginWithRole = useCallback(
    async (expectedRole: UserRole, email: string, password: string) => {
      try {
        const res = await fetch("/api/auth/role/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedRole, email, password }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Sign in failed." };
        }
        setToken(data.token);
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
      phone?: string;
    }) => {
      try {
        const res = await fetch("/api/auth/role/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, error: data.error || "Registration failed." };
        }
        setToken(data.token);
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
    if (activeToken) {
      try {
        await fetch("/api/auth/role/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      } catch {
        // Client memory already cleared
      }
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

  const value = useMemo<RoleAuthContextValue>(
    () => ({
      token,
      user,
      expiresAt,
      isAuthenticated: Boolean(token && user),
      loginWithRole,
      registerUser,
      logout,
      authFetch,
    }),
    [token, user, expiresAt, loginWithRole, registerUser, logout, authFetch]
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
