import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const baseUrl = process.env.NEXT_PUBLIC_URL || new URL(request.url).origin;
  const response = NextResponse.redirect(new URL("/login", baseUrl), {
    status: 303,
  });

  response.cookies.delete({ name: "token", path: "/" });
  response.cookies.delete({ name: "refreshToken", path: "/" });
  response.cookies.delete({ name: "user", path: "/" });

  return response;
}
