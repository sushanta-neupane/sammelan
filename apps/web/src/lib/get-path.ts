import { headers } from "next/headers";

export async function getCurrentPath() {
  const headersList = await headers();
  const domain = headersList.get("host") || "";
  const fullUrl = headersList.get("referer") || "";
  const path = fullUrl.replace(/^https?:\/\//, "").replace(domain, "");
  return path || "/";
}
