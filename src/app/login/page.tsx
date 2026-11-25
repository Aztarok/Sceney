import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth-screen";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";
import { accountDestination } from "@/lib/auth-redirect";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const { error, next } = await searchParams;
  const destination = accountDestination(next);
  if (await getCurrentUser()) redirect(destination);
  return <AuthScreen><AuthForm mode="login" configured={Boolean(getSupabaseConfig())} next={destination} confirmationError={error === "confirmation"} /></AuthScreen>;
}
