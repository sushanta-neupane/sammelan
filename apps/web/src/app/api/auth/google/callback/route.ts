import { type NextRequest, NextResponse } from "next/server";
import END_POINTS from "@/lib/constants/endpoints";

export async function GET(request: NextRequest) {
  const baseUrl = process.env.NEXT_PUBLIC_URL || request.nextUrl.origin;
  try {
    const { searchParams } = request.nextUrl;

    const code = searchParams.get("code");
    const error = searchParams.get("error");

    if (error) {
      const url = new URL("/login", baseUrl);
      url.searchParams.set("oauth", "google");
      url.searchParams.set("oauth_error", "cancelled");
      return NextResponse.redirect(url);
    }

    if (!code) {
      const url = new URL("/login", baseUrl);
      url.searchParams.set("oauth", "google");
      url.searchParams.set("oauth_error", "missing_code");
      return NextResponse.redirect(url);
    }

    const response = await fetch(END_POINTS.OAUTH_LOGIN_GOOGLE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, provider: "google" }),
    });

    const data = await response.json();
    const accessToken = data?.data?.accessToken ?? data?.data?.token;
    const refreshToken = data?.data?.refreshToken;
    const user = data?.data?.user;

    if (!data?.success || !accessToken) {
      console.error("[web google callback] oauth response", data);

      const url = new URL("/login", baseUrl);
      url.searchParams.set("oauth", "google");

      const message = String(data?.message || "");
      if (
        response.status === 409 ||
        message.includes("different login method")
      ) {
        url.searchParams.set("oauth_error", "method_mismatch");
      } else if (message.includes("invalid_grant")) {
        url.searchParams.set("oauth_error", "expired_code");
      } else {
        url.searchParams.set("oauth_error", "failed");
      }

      return NextResponse.redirect(url);
    }

    const res = NextResponse.redirect(new URL("/dashboard", baseUrl));

    res.cookies.set("token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    if (refreshToken) {
      res.cookies.set("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
    }

    if (user) {
      res.cookies.set("user", JSON.stringify(user), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });
    }

    return res;
  } catch (error) {
    console.error("Google OAuth error:", error);

    const url = new URL("/login", baseUrl);
    url.searchParams.set("oauth", "google");
    url.searchParams.set("oauth_error", "failed");
    return NextResponse.redirect(url);
  }
}
