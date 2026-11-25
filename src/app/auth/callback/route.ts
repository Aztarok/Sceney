import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, getSupabaseConfig } from "@/lib/supabase/config";
import { authDestination } from "@/lib/auth-redirect";

export async function GET(request: NextRequest) {
  const base = getSiteUrl() ?? request.url;
  let destination = "/login?error=confirmation";
  const code = request.nextUrl.searchParams.get("code");
  const flowId = request.nextUrl.searchParams.get("sb_flow_id");
  if (getSupabaseConfig() && code) {
    try {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(
        code,
        flowId ? { flowId } : undefined,
      );
      if (!error && data.user && !data.user.is_anonymous) {
        destination = authDestination(request.nextUrl.searchParams.get("next"));
      }
    } catch {
      // Failed, used, or expired codes return to a safe page without error details.
    }
  }
  const response = NextResponse.redirect(new URL(destination, base));
  response.headers.set(
    "Cache-Control",
    "private, no-cache, no-store, must-revalidate, max-age=0",
  );
  return response;
}
