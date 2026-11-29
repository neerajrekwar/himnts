import type { PublicRoleAccount } from "@/lib/admin-types";

export function sanitizeUsernameSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

export function deriveAccountUsername(
  name: string,
  email: string,
  explicitUsername?: string
): string {
  const fromExplicit = explicitUsername
    ? sanitizeUsernameSlug(explicitUsername)
    : "";
  if (fromExplicit.length >= 2) return fromExplicit;

  const emailLocal = sanitizeUsernameSlug(email.split("@")[0] || "");
  if (emailLocal.length >= 2) return emailLocal;

  const fromName = sanitizeUsernameSlug(name);
  if (fromName.length >= 2) return fromName;

  return "member";
}

export function getUserPortalPath(
  user: Pick<PublicRoleAccount, "role" | "name" | "email" | "username"> | null | undefined,
  subpath = ""
): string {
  if (!user) return "/login";
  if (user.role === "worker") return "/wks";
  if (user.role === "admin") return "/admin/adm";
  const handle = deriveAccountUsername(user.name, user.email, user.username);
  const suffix = subpath
    ? subpath.startsWith("/")
      ? subpath
      : `/${subpath}`
    : "";
  return `/u/${encodeURIComponent(handle)}${suffix}`;
}
