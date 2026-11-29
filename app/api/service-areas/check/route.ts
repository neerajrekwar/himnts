import { NextRequest, NextResponse } from "next/server";

import { readAdminDb } from "@/lib/admin-store";

export async function GET(req: NextRequest) {
  const rawPin = req.nextUrl.searchParams.get("pincode") || "";
  const pincode = rawPin.replace(/\D/g, "").slice(0, 6);

  const db = await readAdminDb();
  const activeAreas = db.serviceAreas.filter((area) => area.isActive);

  if (!pincode) {
    return NextResponse.json({
      activeZones: activeAreas.map((area) => ({
        id: area.id,
        zoneName: area.zoneName,
        city: area.city,
        pincodes: area.pincodes,
        expressSla: area.expressSla,
        deliveryFee: area.deliveryFee,
        isSameDayAvailable: area.isSameDayAvailable,
      })),
    });
  }

  if (pincode.length !== 6) {
    return NextResponse.json(
      {
        available: false,
        pincode,
        message: "Please enter a valid 6-digit pincode.",
      },
      { status: 400 }
    );
  }

  const matched = activeAreas.find((area) => area.pincodes.includes(pincode));
  if (!matched) {
    return NextResponse.json({
      available: false,
      pincode,
      message: `Service is not currently available in pincode ${pincode}.`,
      activeZones: activeAreas.map((area) => ({
        zoneName: area.zoneName,
        city: area.city,
        pincodes: area.pincodes,
      })),
    });
  }

  return NextResponse.json({
    available: true,
    pincode,
    zoneName: matched.zoneName,
    city: matched.city,
    expressSla: matched.expressSla,
    deliveryFee: matched.deliveryFee,
    isSameDayAvailable: matched.isSameDayAvailable,
  });
}
