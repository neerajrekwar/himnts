import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Admin provisioning via web is disabled." },
    { status: 403 }
  );
}
