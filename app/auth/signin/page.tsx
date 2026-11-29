"use client";

import Link from "next/link";
import { ArrowRight, HardHat, KeyRound, ShieldCheck, User } from "lucide-react";

import { SwissSubHeader } from "@/components/himnts/SwissSubHeader";

export default function SignInRoleDirectory() {
  return (
    <div className="min-h-screen bg-[#F9F9F8] text-[#111111] flex flex-col">
      <SwissSubHeader />

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 border-b border-[#111111]">
        <section className="lg:col-span-6 p-6 sm:p-10 lg:border-r border-[#111111] flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF4D00]">
              [SYS.AUTH {"//"} ROLE-BASED ACCESS DIRECTORY]
            </p>
            <h1 className="text-4xl sm:text-6xl font-black uppercase tracking-tighter leading-[0.95] text-[#111111]">
              SELECT YOUR
              <br />
              HIMNTS PORTAL.
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-zinc-700 leading-relaxed">
              Himnts uses dedicated role-scoped login gateways for Customers,
              Field Workers, and Operations Admins. Choose your portal below.
            </p>
          </div>

          <div className="border border-[#111111] bg-white p-4 font-mono text-xs uppercase text-zinc-600">
            ALL ROLE CREDENTIALS ARE SALTED SCRYPT HASHES MANAGED VIA TERMINAL
            CLI OR PORTAL REGISTRATION.
          </div>
        </section>

        <section className="lg:col-span-6 bg-white flex flex-col divide-y divide-[#111111] border-t lg:border-t-0 border-[#111111]">
          <div className="bg-[#111111] text-white px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>AVAILABLE ROLE GATEWAYS (3)</span>
            <KeyRound className="h-3.5 w-3.5 text-[#FF4D00]" />
          </div>

          <Link
            className="p-6 sm:p-8 flex items-center justify-between gap-4 hover:bg-[#F9F9F8] transition-colors group"
            href="/login"
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-bold uppercase text-[#FF4D00] flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                <span>ROLE: USER · /LOGIN</span>
              </p>
              <h2 className="text-xl font-black uppercase tracking-tight">
                CUSTOMER BOOKING HUB
              </h2>
              <p className="text-xs text-zinc-600">
                Track active celebration orders, apply member coupons, and lock
                90-minute arrival slots.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 group-hover:text-[#FF4D00]" />
          </Link>

          <Link
            className="p-6 sm:p-8 flex items-center justify-between gap-4 hover:bg-[#F9F9F8] transition-colors group"
            href="/wks/login"
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-bold uppercase text-[#FF4D00] flex items-center gap-1.5">
                <HardHat className="h-3.5 w-3.5" />
                <span>ROLE: WORKER · /WKS/LOGIN</span>
              </p>
              <h2 className="text-xl font-black uppercase tracking-tight">
                FIELD DECORATOR DISPATCH
              </h2>
              <p className="text-xs text-zinc-600">
                View assigned crew installations, update on-site progress, and
                log prop pickups.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 group-hover:text-[#FF4D00]" />
          </Link>

          <Link
            className="p-6 sm:p-8 flex items-center justify-between gap-4 hover:bg-[#F9F9F8] transition-colors group"
            href="/admin/login"
          >
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-bold uppercase text-[#FF4D00] flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>ROLE: ADMIN · /ADMIN/LOGIN</span>
              </p>
              <h2 className="text-xl font-black uppercase tracking-tight">
                OPERATIONS &amp; CMS CONSOLE
              </h2>
              <p className="text-xs text-zinc-600">
                Manage packages, pricing, service areas, coupons, blogs, and
                booking dispatch.
              </p>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 group-hover:text-[#FF4D00]" />
          </Link>
        </section>
      </main>
    </div>
  );
}
