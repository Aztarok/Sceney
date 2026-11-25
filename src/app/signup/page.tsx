import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth-screen";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";
import { accountDestination } from "@/lib/auth-redirect";
import { getSiteUrl, getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Create an account", robots: { index: false, follow: false } };

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const destination = accountDestination((await searchParams).next);
  if (await getCurrentUser()) redirect(destination);
  return <AuthScreen><AuthForm mode="signup" configured={Boolean(getSupabaseConfig() && getSiteUrl())} next={destination} /></AuthScreen>;
}
