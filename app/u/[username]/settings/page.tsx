"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Lock, User } from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import type { PublicRoleAccount } from "@/lib/admin-types";
import {
  deriveAccountUsername,
  getUserPortalPath,
} from "@/lib/user-portal";

export default function UserSettingsPage() {
  const router = useRouter();
  const { user, authFetch, updateSessionUser } = useRoleAuth();

  const [name, setName] = useState(user?.name || "");
  const [username, setUsername] = useState(
    user
      ? deriveAccountUsername(user.name, user.email, user.username)
      : ""
  );
  const [phone, setPhone] = useState(user?.phone || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedBanner, setSavedBanner] = useState("");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSavedBanner("");

    setSaving(true);
    try {
      const res = await authFetch("/api/user/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name,
          username,
          phone,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to update profile.");
        return;
      }
      const nextUser = data.user as PublicRoleAccount;
      updateSessionUser(nextUser, data.token);
      setCurrentPassword("");
      setNewPassword("");
      setSavedBanner("PROFILE & SECURITY SETTINGS UPDATED.");
      router.replace(getUserPortalPath(nextUser, "/settings"));
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white border-b border-[#111111]">
      <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider">
        CUSTOMER PROFILE &amp; SECURITY SETTINGS
      </div>

      <form
        className="max-w-2xl p-6 sm:p-8 space-y-6"
        onSubmit={handleSave}
      >
        {savedBanner && (
          <div className="border border-[#111111] bg-[#F9F9F8] p-3 font-mono text-xs font-bold text-[#111111] flex items-center gap-2">
            <Check className="h-4 w-4 text-[#FF4D00] shrink-0" />
            <span>{savedBanner}</span>
          </div>
        )}

        {error && (
          <div className="border border-[#FF4D00] bg-[#FF4D00]/10 p-3 font-mono text-xs font-bold text-[#FF4D00]">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00] flex items-center gap-2">
            <User className="h-3.5 w-3.5" />
            <span>ACCOUNT IDENTITY</span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="set-name"
              >
                FULL NAME *
              </label>
              <input
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="set-name"
                minLength={2}
                required
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="set-username"
              >
                PORTAL USERNAME (/u/...) *
              </label>
              <input
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="set-username"
                minLength={3}
                required
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="set-phone"
              >
                MOBILE NUMBER *
              </label>
              <input
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="set-phone"
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <span className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5 text-zinc-500">
                REGISTERED EMAIL
              </span>
              <div className="h-11 flex items-center border border-[#D4D4D8] bg-[#F9F9F8] px-3 font-mono text-xs text-zinc-600">
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#111111] pt-6 space-y-4">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00] flex items-center gap-2">
            <Lock className="h-3.5 w-3.5" />
            <span>CHANGE PASSWORD (OPTIONAL)</span>
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="set-cur-pass"
              >
                CURRENT PASSWORD
              </label>
              <input
                autoComplete="current-password"
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="set-cur-pass"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div>
              <label
                className="block font-mono text-[11px] font-bold uppercase tracking-wider mb-1.5"
                htmlFor="set-new-pass"
              >
                NEW PASSWORD (MIN 8 CHARS)
              </label>
              <input
                autoComplete="new-password"
                className="h-11 w-full rounded-none border border-[#111111] bg-[#F9F9F8] px-3 font-mono text-sm text-[#111111] focus:bg-white focus:border-[#FF4D00] focus:outline-none"
                id="set-new-pass"
                minLength={8}
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
          </div>
        </div>

        <button
          className="h-12 bg-[#FF4D00] px-8 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-[#111111] transition-colors disabled:opacity-50 cursor-pointer"
          disabled={saving}
          type="submit"
        >
          {saving ? "SAVING CHANGES..." : "SAVE PROFILE SETTINGS →"}
        </button>
      </form>
    </div>
  );
}
