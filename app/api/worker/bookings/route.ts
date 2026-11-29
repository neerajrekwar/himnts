import { NextRequest, NextResponse } from "next/server";

import { requireRoleAuth } from "@/lib/admin-auth";
import { readAdminDb, writeAdminDb } from "@/lib/admin-store";
import type { BookingWorkflowStatus } from "@/lib/admin-types";

const WORKER_ALLOWED_STATUSES: BookingWorkflowStatus[] = [
  "Stylist Assigned",
  "In Progress",
  "Pickup Pending",
  "Completed",
];

export async function GET(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  const db = await readAdminDb();
  const crewName = (auth.session.crewName || "").trim().toLowerCase();

  // Admins or workers with no specific crew filter see all active/scheduled dispatch jobs;
  // crew-scoped workers see jobs assigned to their crew plus unassigned "Pending Dispatch" jobs.
  const visibleBookings = db.bookings.filter((booking) => {
    if (auth.session.role === "admin" || !crewName) return true;
    const assigned = booking.assignedStylist.trim().toLowerCase();
    return (
      assigned === crewName ||
      assigned.includes(crewName) ||
      assigned === "pending dispatch" ||
      assigned === ""
    );
  });

  const stats = {
    assigned: visibleBookings.filter(
      (b) => b.status === "Confirmed" || b.status === "Stylist Assigned"
    ).length,
    inProgress: visibleBookings.filter((b) => b.status === "In Progress").length,
    pickupPending: visibleBookings.filter((b) => b.status === "Pickup Pending")
      .length,
    completed: visibleBookings.filter((b) => b.status === "Completed").length,
  };

  return NextResponse.json({
    worker: {
      id: auth.session.accountId,
      name: auth.session.name,
      email: auth.session.sub,
      role: auth.session.role,
      crewName: auth.session.crewName || "All NCR Crews",
    },
    stats,
    bookings: visibleBookings,
  });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRoleAuth(req, ["worker", "admin"]);
  if (!auth.ok) return auth.response;

  let body: {
    id?: unknown;
    status?: unknown;
    notes?: unknown;
    claimJob?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const bookingId = typeof body.id === "string" ? body.id.trim() : "";
  if (!bookingId) {
    return NextResponse.json(
      { error: "Booking id is required." },
      { status: 400 }
    );
  }

  const db = await readAdminDb();
  const idx = db.bookings.findIndex(
    (b) => b.id === bookingId || b.orderId === bookingId
  );
  if (idx === -1) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const target = db.bookings[idx];

  // Enforce crew ownership for non-admin workers
  if (auth.session.role === "worker" && auth.session.crewName) {
    const workerCrew = auth.session.crewName.trim().toLowerCase();
    const assigned = target.assignedStylist.trim().toLowerCase();
    const isUnassigned = assigned === "" || assigned === "pending dispatch";
    if (!isUnassigned && assigned !== workerCrew && !assigned.includes(workerCrew)) {
      return NextResponse.json(
        { error: "This job is assigned to a different styling crew." },
        { status: 403 }
      );
    }
  }

  const nextStatus =
    typeof body.status === "string" ? body.status.trim() : undefined;
  if (
    nextStatus !== undefined &&
    !WORKER_ALLOWED_STATUSES.includes(nextStatus as BookingWorkflowStatus)
  ) {
    return NextResponse.json(
      {
        error: `Workers can only set status to: ${WORKER_ALLOWED_STATUSES.join(", ")}`,
      },
      { status: 400 }
    );
  }

  const nextNotes =
    typeof body.notes === "string" ? body.notes.trim().slice(0, 500) : undefined;
  const shouldClaim =
    Boolean(body.claimJob) &&
    (target.assignedStylist.trim().toLowerCase() === "pending dispatch" ||
      target.assignedStylist.trim() === "");

  const updated = {
    ...target,
    ...(shouldClaim
      ? {
          assignedStylist:
            auth.session.crewName || auth.session.name || auth.session.sub,
          status:
            target.status === "Confirmed"
              ? ("Stylist Assigned" as BookingWorkflowStatus)
              : target.status,
        }
      : {}),
    ...(nextStatus ? { status: nextStatus as BookingWorkflowStatus } : {}),
    ...(nextNotes !== undefined ? { notes: nextNotes } : {}),
  };

  db.bookings[idx] = updated;
  await writeAdminDb(db);

  return NextResponse.json({ item: updated });
}
