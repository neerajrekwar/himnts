"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Tag } from "lucide-react";

import { useRoleAuth } from "@/components/himnts/auth/RoleAuthContext";
import { getUserPortalPath } from "@/lib/user-portal";

interface MemberCoupon {
  code: string;
  description: string;
  discountType: string;
  discountValue: number;
  minOrderValue: number;
}

export default function UserCouponsPage() {
  const { user, authFetch } = useRoleAuth();
  const [coupons, setCoupons] = useState<MemberCoupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState("");

  useEffect(() => {
    let active = true;
    authFetch("/api/user/bookings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setCoupons(
          Array.isArray(data.activeCoupons) ? data.activeCoupons : []
        );
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [authFetch]);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(""), 2000);
    } catch {
      setCopiedCode(code);
    }
  };

  const bookingsHref = getUserPortalPath(user, "/bookings");

  return (
    <div className="border-b border-[#111111] bg-white">
      <div className="bg-[#111111] text-white px-6 py-3 flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
        <span className="inline-flex items-center gap-2">
          <Tag className="h-3.5 w-3.5 text-[#FF4D00]" />
          <span>ACTIVE MEMBER PROMO CODES ({coupons.length})</span>
        </span>
        <Link className="text-[#FF4D00] hover:underline" href={bookingsHref}>
          APPLY AT CHECKOUT →
        </Link>
      </div>

      {loading ? (
        <div className="p-8 font-mono text-xs uppercase text-zinc-500">
          LOADING MEMBER COUPONS...
        </div>
      ) : coupons.length === 0 ? (
        <div className="p-8 font-mono text-xs uppercase text-zinc-600">
          NO ACTIVE PROMO CODES AVAILABLE RIGHT NOW.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 bg-[#111111] gap-[1px]">
          {coupons.map((c) => {
            const copied = copiedCode === c.code;
            return (
              <article
                key={c.code}
                className="bg-white p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="bg-[#111111] text-white px-3 py-1 font-mono text-sm font-black uppercase tracking-wider">
                      {c.code}
                    </span>
                    <span className="font-mono text-xs font-bold uppercase text-[#FF4D00]">
                      {c.discountType === "percentage"
                        ? `${c.discountValue}% OFF`
                        : `₹${c.discountValue} OFF`}
                    </span>
                  </div>
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    {c.description}
                  </p>
                  <p className="font-mono text-[11px] uppercase text-zinc-500">
                    MINIMUM ORDER: ₹{c.minOrderValue.toLocaleString("en-IN")}
                  </p>
                </div>

                <div className="flex items-stretch border border-[#111111] divide-x divide-[#111111]">
                  <button
                    className="flex-1 py-2.5 px-3 font-mono text-xs font-bold uppercase flex items-center justify-center gap-1.5 bg-[#F9F9F8] hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
                    type="button"
                    onClick={() => void handleCopy(c.code)}
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#FF4D00]" />
                        <span>COPIED</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>COPY CODE</span>
                      </>
                    )}
                  </button>
                  <Link
                    className="flex-1 py-2.5 px-3 font-mono text-xs font-bold uppercase flex items-center justify-center bg-[#FF4D00] text-white hover:bg-[#111111] transition-colors"
                    href={bookingsHref}
                  >
                    USE NOW →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
