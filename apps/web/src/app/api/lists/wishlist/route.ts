import { NextResponse } from "next/server";
import { fetchWithAuthRetry, getCookies } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const page = url.searchParams.get("page") || "1";
  const limit = url.searchParams.get("limit") || "8";

  const token = await getCookies();

  if (!token) {
    return NextResponse.json(
      {
        success: false,
        message: "Unauthorized",
        data: null,
        statusCode: 401,
      },
      { status: 401 },
    );
  }

  const endpoint = new URL(END_POINTS.WISHLIST);
  endpoint.searchParams.set("page", page);
  endpoint.searchParams.set("limit", limit);

  const response = await fetchWithAuthRetry(endpoint, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
  });

  const payload = await response.json();
  return NextResponse.json(payload, { status: response.status });
}
