import { releaseFeatures } from "../release-features.ts";

export function getSupabaseConfig() {
  if (!releaseFeatures.accounts) return null;
  const url = parseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key || !isPublicKey(key)) return null;
  return { url, key };
}

// Email destinations come from deployment configuration, never a request Host.
export function getSiteUrl() {
  return parseOrigin(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.NODE_ENV === "development"
        ? "http://localhost:3000"
        : undefined),
  );
}

function parseOrigin(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (
      (url.protocol !== "https:" && !(local && url.protocol === "http:")) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
      return null;
    return url.origin;
  } catch {
    return null;
  }
}

function isPublicKey(key: string) {
  if (/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)) return true;
  // Support existing legacy anon keys, but reject privileged service-role keys.
  try {
    const [, payload] = key.split(".");
    if (!payload || key.split(".").length !== 3) return false;
    const decoded: unknown = JSON.parse(
      atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
    );
    return (
      typeof decoded === "object" &&
      decoded !== null &&
      "role" in decoded &&
      decoded.role === "anon"
    );
  } catch {
    return false;
  }
}
