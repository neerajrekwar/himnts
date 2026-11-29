import { NextRequest, NextResponse } from "next/server";

interface NominatimAddress {
  postcode?: string;
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  state_district?: string;
  state?: string;
}

interface NominatimResponse {
  display_name?: string;
  address?: NominatimAddress;
}

export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lon = Number(req.nextUrl.searchParams.get("lon"));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return NextResponse.json(
      { error: "Valid latitude and longitude coordinates are required." },
      { status: 400 }
    );
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat.toFixed(6)
    )}&lon=${encodeURIComponent(lon.toFixed(6))}&addressdetails=1&zoom=18`;

    const res = await fetch(url, {
      headers: {
        "User-Agent": "HimntsEventsPlatform/1.0 (https://himnts.in)",
        Accept: "application/json",
        "Accept-Language": "en",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Reverse geocoding service unavailable right now." },
        { status: 502 }
      );
    }

    const data = (await res.json()) as NominatimResponse;
    const addr = data.address ?? {};

    let pincode = (addr.postcode || "").replace(/\D/g, "").slice(0, 6);
    if (pincode.length !== 6 && data.display_name) {
      const match = data.display_name.match(/\b([1-9]\d{5})\b/);
      if (match?.[1]) {
        pincode = match[1];
      }
    }

    const street = [addr.house_number, addr.road]
      .filter((part): part is string => Boolean(part && part.trim()))
      .join(" ")
      .slice(0, 120);
    const locality = (
      addr.neighbourhood ||
      addr.suburb ||
      addr.city_district ||
      ""
    ).slice(0, 100);
    const city = (
      addr.city ||
      addr.town ||
      addr.village ||
      addr.state_district ||
      ""
    ).slice(0, 80);
    const state = (addr.state || "").slice(0, 60);

    const localityParts = [street, locality, city].filter((part): part is string =>
      Boolean(part && part.trim())
    );
    const uniqueParts = Array.from(new Set(localityParts));
    const area = uniqueParts.join(", ").slice(0, 180);

    if (pincode.length !== 6) {
      return NextResponse.json(
        {
          error:
            "Could not resolve a 6-digit Indian pincode for your current coordinates. Please enter pincode manually.",
          area,
          street,
          locality,
          city,
          state,
          lat: Number(lat.toFixed(6)),
          lon: Number(lon.toFixed(6)),
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      pincode,
      area,
      street,
      locality,
      city,
      state,
      lat: Number(lat.toFixed(6)),
      lon: Number(lon.toFixed(6)),
    });
  } catch {
    return NextResponse.json(
      { error: "Location lookup timed out. Please enter pincode manually." },
      { status: 502 }
    );
  }
}
