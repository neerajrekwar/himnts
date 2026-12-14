import { NextRequest, NextResponse } from "next/server";

import {
  attachRoleSessionCookie,
  createRoleSessionToken,
  requireRoleAuth,
  toPublicAccount,
} from "@/lib/admin-auth";
import {
  getOrBuildWorkerProfile,
  getWorkerSlug,
  readAdminDb,
  WORKER_DISPATCH_SLOTS,
  WORKER_NCR_ZONES,
  writeAdminDb,
} from "@/lib/admin-store";
import type { WorkerDaySchedule, WorkerKitItem } from "@/lib/admin-types";

const VALID_DAYS = new Set<WorkerDaySchedule["day"]>([
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
  "SUN",
]);
const VALID_SLOTS = new Set<string>(WORKER_DISPATCH_SLOTS);

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const account = db.accounts.find((a) => a.id === auth.session.accountId);
  if (!account) {
    return NextResponse.json(
      { error: "Worker account not found." },
      { status: 404 }
    );
  }

  const profile = getOrBuildWorkerProfile(db, account);
  const workerSlug = getWorkerSlug(account);

  return NextResponse.json({
    user: toPublicAccount(account),
    workerSlug,
    profile,
    availableZones: [...WORKER_NCR_ZONES],
    dispatchSlots: [...WORKER_DISPATCH_SLOTS],
  });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    name?: unknown;
    crewName?: unknown;
    phone?: unknown;
    specialty?: unknown;
    bio?: unknown;
    experienceYears?: unknown;
    vehicleType?: unknown;
    activeZones?: unknown;
    acceptingExpress?: unknown;
    maxDailyJobs?: unknown;
    weeklySchedule?: unknown;
    kitChecklist?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const idx = db.accounts.findIndex((a) => a.id === auth.session.accountId);
  if (idx === -1) {
    return NextResponse.json(
      { error: "Worker account not found." },
      { status: 404 }
    );
  }

  const currentAccount = db.accounts[idx];
  const currentProfile = getOrBuildWorkerProfile(db, currentAccount);
  const now = new Date().toISOString();

  const nextName =
    typeof body.name === "string"
      ? body.name.trim().slice(0, 80)
      : currentAccount.name;
  if (nextName.length < 2) {
    return NextResponse.json(
      { error: "Worker display name must be at least 2 characters." },
      { status: 400 }
    );
  }

  const nextCrewName =
    typeof body.crewName === "string"
      ? body.crewName.trim().slice(0, 80)
      : currentAccount.crewName;
  if (currentAccount.role === "worker" && nextCrewName.length < 2) {
    return NextResponse.json(
      { error: "Crew name must be at least 2 characters." },
      { status: 400 }
    );
  }

  const nextPhone =
    typeof body.phone === "string"
      ? body.phone.trim().slice(0, 24)
      : currentAccount.phone;
  if (nextPhone) {
    const digits = nextPhone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) {
      return NextResponse.json(
        { error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }
  }

  const nextSpecialty =
    typeof body.specialty === "string"
      ? body.specialty.trim().slice(0, 140) || currentProfile.specialty
      : currentProfile.specialty;

  const nextBio =
    typeof body.bio === "string"
      ? body.bio.trim().slice(0, 400)
      : currentProfile.bio;

  const expNum = Number(body.experienceYears);
  const nextExperienceYears =
    body.experienceYears !== undefined && Number.isFinite(expNum)
      ? Math.max(0, Math.min(40, Math.round(expNum)))
      : currentProfile.experienceYears;

  const nextVehicleType =
    typeof body.vehicleType === "string"
      ? body.vehicleType.trim().slice(0, 80)
      : currentProfile.vehicleType;

  const nextActiveZones = Array.isArray(body.activeZones)
    ? body.activeZones
        .map((z) => String(z).trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 12)
    : currentProfile.activeZones;

  const nextAcceptingExpress =
    typeof body.acceptingExpress === "boolean"
      ? body.acceptingExpress
      : currentProfile.acceptingExpress;

  const maxJobsNum = Number(body.maxDailyJobs);
  const nextMaxDailyJobs =
    body.maxDailyJobs !== undefined && Number.isFinite(maxJobsNum)
      ? Math.max(1, Math.min(12, Math.round(maxJobsNum)))
      : currentProfile.maxDailyJobs;

  let nextWeeklySchedule = currentProfile.weeklySchedule;
  if (Array.isArray(body.weeklySchedule)) {
    const sanitized: WorkerDaySchedule[] = [];
    for (const rawDay of body.weeklySchedule) {
      if (!rawDay || typeof rawDay !== "object") continue;
      const obj = rawDay as Record<string, unknown>;
      const dayCode = String(obj.day || "").toUpperCase() as WorkerDaySchedule["day"];
      if (!VALID_DAYS.has(dayCode)) continue;
      const slots = Array.isArray(obj.slots)
        ? obj.slots
            .map((s) => String(s).trim())
            .filter((s) => VALID_SLOTS.has(s))
        : [];
      sanitized.push({
        day: dayCode,
        enabled: Boolean(obj.enabled),
        slots,
      });
    }
    if (sanitized.length === 7) {
      nextWeeklySchedule = sanitized;
    }
  }

  let nextKitChecklist = currentProfile.kitChecklist;
  if (Array.isArray(body.kitChecklist)) {
    const sanitizedKit: WorkerKitItem[] = [];
    for (const item of body.kitChecklist.slice(0, 12)) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      const id = String(obj.id || "").trim().slice(0, 40);
      const label = String(obj.label || "").trim().slice(0, 100);
      if (!id || !label) continue;
      sanitizedKit.push({
        id,
        label,
        ready: Boolean(obj.ready),
      });
    }
    if (sanitizedKit.length > 0) {
      nextKitChecklist = sanitizedKit;
    }
  }

  const updatedAccount = {
    ...currentAccount,
    name: nextName,
    crewName: nextCrewName,
    phone: nextPhone,
    updatedAt: now,
  };
  db.accounts[idx] = updatedAccount;

  const updatedProfile = {
    ...currentProfile,
    workerId: updatedAccount.id,
    specialty: nextSpecialty,
    bio: nextBio,
    experienceYears: nextExperienceYears,
    vehicleType: nextVehicleType,
    activeZones:
      nextActiveZones.length > 0 ? nextActiveZones : ["Dwarka", "South Delhi"],
    acceptingExpress: nextAcceptingExpress,
    maxDailyJobs: nextMaxDailyJobs,
    weeklySchedule: nextWeeklySchedule,
    kitChecklist: nextKitChecklist,
    updatedAt: now,
  };

  const profiles = [...(db.workerProfiles ?? [])];
  const pIdx = profiles.findIndex((p) => p.workerId === updatedAccount.id);
  if (pIdx >= 0) {
    profiles[pIdx] = updatedProfile;
  } else {
    profiles.unshift(updatedProfile);
  }
  db.workerProfiles = profiles;

  await writeAdminDb(db);

  const session = createRoleSessionToken({
    id: updatedAccount.id,
    email: updatedAccount.email,
    username: updatedAccount.username,
    name: updatedAccount.name,
    role: updatedAccount.role,
    crewName: updatedAccount.crewName,
    phone: updatedAccount.phone,
  });

  const response = NextResponse.json({
    token: session.token,
    expiresAt: session.expiresAt,
    user: toPublicAccount(updatedAccount),
    workerSlug: getWorkerSlug(updatedAccount),
    profile: updatedProfile,
  });

  if (updatedAccount.role !== "admin") {
    attachRoleSessionCookie(response, session.token);
  }

  return response;
}
