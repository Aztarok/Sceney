import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthScreen } from "@/components/auth-screen";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Choose a new password", robots: { index: false, follow: false } };

export default async function ResetPasswordPage() {
  if (!(await getCurrentUser())) redirect("/forgot-password?error=expired");
  return <AuthScreen><AuthForm mode="reset" configured={Boolean(getSupabaseConfig())} /></AuthScreen>;
}
