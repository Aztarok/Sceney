import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { contentSecurityPolicy } from "@/lib/security-headers";

export async function proxy(request: NextRequest) {
  const config = getSupabaseConfig();
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp = contentSecurityPolicy(
    nonce,
    process.env.NODE_ENV === "development",
    config?.url,
  );
  const requestHeaders = new Headers(request.headers);
  // A client cannot choose the nonce used for trusted server-rendered scripts.
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const next = () =>
    NextResponse.next({ request: { headers: requestHeaders } });
  let response = next();

  if (config) {
    const supabase = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          requestHeaders.set("cookie", request.cookies.toString());
          const refreshed = next();
          // Keep earlier writes if the SDK refreshes or clears more than once.
          response.cookies
            .getAll()
            .forEach((cookie) => refreshed.cookies.set(cookie));
          for (const key of ["Cache-Control", "Expires", "Pragma"]) {
            const value = response.headers.get(key);
            if (value) refreshed.headers.set(key, value);
          }
          cookiesToSet.forEach(({ name, value, options }) =>
            refreshed.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            refreshed.headers.set(key, value),
          );
          response = refreshed;
        },
      },
    });
    try {
      await supabase.auth.getClaims();
    } catch {
      // Public pages also work when the session cannot be refreshed.
    }
  }

  response.headers.set("Content-Security-Policy", csp);
  response.headers.set(
    "Cache-Control",
    "private, no-cache, no-store, must-revalidate, max-age=0",
  );
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
