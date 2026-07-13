import { NextResponse } from "next/server";
import { fetchWithAuthRetry, getCookies } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const page = url.searchParams.get("page") || "1";
  const limit = url.searchParams.get("limit") || "8";
  const latitude = url.searchParams.get("latitude");
  const longitude = url.searchParams.get("longitude");
  const minRadiusKm = url.searchParams.get("minRadiusKm") || "0";
  const radiusKm = url.searchParams.get("radiusKm") || "30";
  const q = url.searchParams.get("q") || "";
  const tag = url.searchParams.get("tag") || "";

  if (!latitude || !longitude) {
    return NextResponse.json(
      {
        success: false,
        message: "Latitude and longitude are required",
        data: null,
        statusCode: 400,
      },
      { status: 400 },
    );
  }

  const token = await getCookies();
  const endpoint = new URL(END_POINTS.GET_NEARBY_EVENTS);
  endpoint.searchParams.set("page", page);
  endpoint.searchParams.set("limit", limit);
  endpoint.searchParams.set("latitude", latitude);
  endpoint.searchParams.set("longitude", longitude);
  endpoint.searchParams.set("minRadiusKm", minRadiusKm);
  endpoint.searchParams.set("radiusKm", radiusKm);
  if (q.trim()) {
    endpoint.searchParams.set("q", q.trim());
  }
  if (tag.trim()) {
    endpoint.searchParams.set("tag", tag.trim());
  }

  const response = await fetchWithAuthRetry(endpoint, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: "no-store",
  });

  const payload = await response.json();
  return NextResponse.json(payload, { status: response.status });
}
