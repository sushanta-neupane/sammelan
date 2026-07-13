import { cookies } from "next/headers";
import "server-only";
import END_POINTS from "@/lib/constants/endpoints";

export type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T | null;
  statusCode: number;
};

type AuthUser = Record<string, unknown>;

type AuthRefreshPayload = {
  accessToken?: string;
  refreshToken?: string;
  token?: string;
  user?: AuthUser | null;
};

const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

const tryMutateCookies = async (
  mutate: (store: Awaited<ReturnType<typeof cookies>>) => void,
) => {
  try {
    const store = await cookies();
    mutate(store);
    return true;
  } catch {
    return false;
  }
};

const parseJwtPayload = (token: string) => {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      exp?: number;
    };
  } catch {
    return null;
  }
};

const isTokenExpired = (token: string) => {
  const payload = parseJwtPayload(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now();
};

export const clearAuthCookies = async () => {
  await tryMutateCookies((c) => {
    c.delete({ name: "token", path: "/" });
    c.delete({ name: "refreshToken", path: "/" });
    c.delete({ name: "user", path: "/" });
  });
};

export const saveAuthCookies = async (payload: AuthRefreshPayload) => {
  const accessToken = payload.accessToken || payload.token;
  await tryMutateCookies((c) => {
    if (accessToken) {
      c.set("token", accessToken, AUTH_COOKIE_OPTIONS);
    }

    if (payload.refreshToken) {
      c.set("refreshToken", payload.refreshToken, AUTH_COOKIE_OPTIONS);
    }

    if (payload.user) {
      c.set("user", JSON.stringify(payload.user), AUTH_COOKIE_OPTIONS);
    }
  });
};

export const refreshAccessToken = async () => {
  const c = await cookies();
  const refreshToken = c.get("refreshToken")?.value;

  if (!refreshToken) {
    await clearAuthCookies();
    return null;
  }

  try {
    const response = await fetch(END_POINTS.REFRESH_TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");

    if (!isJson) {
      await clearAuthCookies();
      return null;
    }

    const json = (await response.json()) as ApiResponse<AuthRefreshPayload>;

    if (!response.ok || !json.success || !json.data) {
      await clearAuthCookies();
      return null;
    }

    await saveAuthCookies(json.data);
    return json.data.accessToken || json.data.token || null;
  } catch (error) {
    console.error("Token refresh failed:", error);
    await clearAuthCookies();
    return null;
  }
};

const withAuthorizationToken = (
  headersInit: HeadersInit | undefined,
  token: string,
) => {
  const headers = new Headers(headersInit);
  headers.set("Authorization", `Bearer ${token}`);
  return headers;
};

export const fetchWithAuthRetry = async (
  url: string | URL,
  init?: RequestInit,
) => {
  const initialResponse = await fetch(url, init);

  if (initialResponse.status !== 401) {
    return initialResponse;
  }

  const nextToken = await refreshAccessToken();
  if (!nextToken) {
    return initialResponse;
  }

  return fetch(url, {
    ...init,
    headers: withAuthorizationToken(init?.headers, nextToken),
  });
};

export const myFetch = async <T>(
  url: string,
  options?: RequestInit,
): Promise<ApiResponse<T>> => {
  try {
    const hasBearerAuth = new Headers(options?.headers).has("Authorization");
    const response = hasBearerAuth
      ? await fetchWithAuthRetry(url, options)
      : await fetch(url, options);

    // Handle empty responses (e.g. DELETE)
    if (response.status === 204) {
      return {
        success: true,
        message: "No content",
        data: null,
        statusCode: 204,
      };
    }

    const contentType = response.headers.get("content-type") ?? "";
    const isJson = contentType.includes("application/json");

    if (!isJson) {
      const text = await response.text();
      return {
        success: false,
        message: text || response.statusText || "Request failed",
        data: null,
        statusCode: response.status,
      };
    }

    const json = (await response.json()) as Partial<ApiResponse<T>> & {
      success?: boolean;
      message?: string;
      data?: T | null;
    };

    return {
      success: Boolean(json.success),
      message: json.message ?? (response.ok ? "OK" : "Request failed"),
      data: (json.data ?? null) as T | null,
      statusCode: response.status,
    };
  } catch (error) {
    console.error("Fetch failed:", error);

    return {
      success: false,
      message: "Something went wrong",
      data: null,
      statusCode: 500,
    };
  }
};

export const getCookies = async () => {
  const c = await cookies();
  const token = c.get("token")?.value || "";

  if (!token) {
    return "";
  }

  return isTokenExpired(token) ? "" : token;
};
