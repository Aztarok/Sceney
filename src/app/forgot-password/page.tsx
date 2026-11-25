import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth-screen";
import { AuthForm } from "@/components/auth-form";
import { getSiteUrl, getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Reset your password", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <AuthScreen><AuthForm mode="forgot" configured={Boolean(getSupabaseConfig() && getSiteUrl())} sessionExpired={error === "expired"} /></AuthScreen>;
}
