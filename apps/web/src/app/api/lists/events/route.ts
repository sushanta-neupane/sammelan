import { NextResponse } from "next/server";
import { fetchWithAuthRetry, getCookies } from "@/lib/api";
import END_POINTS from "@/lib/constants/endpoints";

const eventScopeMap = {
  featured: END_POINTS.GET_FEATURED_EVENTS,
  my: END_POINTS.GET_MY_EVENTS,
  published: END_POINTS.GET_PUBLISHED_EVENTS,
  upcoming: END_POINTS.GET_UPCOMING_EVENTS,
} as const;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") as
    | keyof typeof eventScopeMap
    | null;
  const page = url.searchParams.get("page") || "1";
  const limit = url.searchParams.get("limit") || "8";
  const q = url.searchParams.get("q") || "";
  const tag = url.searchParams.get("tag") || "";

  if (!scope || !(scope in eventScopeMap)) {
    return NextResponse.json(
      {
        success: false,
        message: "Invalid event scope",
        data: null,
        statusCode: 400,
      },
      { status: 400 },
    );
  }

  const token = await getCookies();
  const endpoint = new URL(eventScopeMap[scope]);
  endpoint.searchParams.set("page", page);
  endpoint.searchParams.set("limit", limit);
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
