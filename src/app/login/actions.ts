"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl, getSupabaseConfig } from "@/lib/supabase/config";
import type { AuthState } from "@/lib/auth-state";
import { accountDestination, type authDestination } from "@/lib/auth-redirect";

const unavailable: AuthState = {
  kind: "error",
  message: "Sign-in isn't available yet. Please try again later.",
};

function emailFrom(formData: FormData) {
  const email = formData.get("email");
  return typeof email === "string" &&
    email.trim().length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? email.trim()
    : null;
}

function callbackUrl(site: string, destination: ReturnType<typeof authDestination>) {
  const url = new URL("/auth/callback", site);
  url.searchParams.set("next", destination);
  return url.toString();
}

export async function authenticate(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!getSupabaseConfig()) return unavailable;
  const email = emailFrom(formData);
  const password = formData.get("password");
  const mode = formData.get("mode");
  const next = accountDestination(formData.get("next"));
  if (
    !email ||
    typeof password !== "string" ||
    !password.length ||
    password.length > 128 ||
    (mode !== "login" && mode !== "signup")
  ) {
    return { kind: "error", message: "Enter a valid email and password." };
  }
  if (mode === "signup" && password.length < 8) {
    return {
      kind: "error",
      message: "Use at least 8 characters for your password.",
    };
  }

  try {
    const supabase = await createClient();
    if (mode === "signup") {
      const site = getSiteUrl();
      if (!site) return unavailable;
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callbackUrl(site, next) },
      });
      if (error) {
        return {
          kind: "error",
          message:
            "We couldn't create your account. Try again, or sign in if you already have one.",
        };
      }
      if (!data.session) {
        return {
          kind: "success",
          message:
            "Check your email to confirm your account. Open the link in this browser to continue.",
        };
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return {
          kind: "error",
          message:
            "Sign-in failed. Check your email and password, and confirm your email first.",
        };
      }
    }
  } catch {
    return {
      kind: "error",
      message: "We couldn't reach sign-in. Please try again.",
    };
  }
  revalidatePath("/", "layout");
  redirect(next);
}

export async function requestPasswordReset(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const site = getSiteUrl();
  if (!getSupabaseConfig() || !site) return unavailable;
  const email = emailFrom(formData);
  if (!email) return { kind: "error", message: "Enter a valid email address." };
  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: callbackUrl(site, "/reset-password"),
    });
    if (error)
      return {
        kind: "error",
        message:
          "We couldn't send a reset link. Wait a moment, then try again.",
      };
  } catch {
    return {
      kind: "error",
      message: "We couldn't reach sign-in. Please try again.",
    };
  }
  // Do not reveal whether the email has an account.
  return {
    kind: "success",
    message:
      "If an account uses that email, a reset link is on its way. Open it in this browser.",
  };
}

export async function updatePassword(
  _previous: AuthState,
  formData: FormData,
): Promise<AuthState> {
  if (!getSupabaseConfig()) return unavailable;
  const password = formData.get("password");
  const confirmPassword = formData.get("confirmPassword");
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    return {
      kind: "error",
      message: "Use a password between 8 and 128 characters.",
    };
  }
  if (password !== confirmPassword)
    return { kind: "error", message: "Your passwords don't match." };
  try {
    const supabase = await createClient();
    const { data, error: userError } = await supabase.auth.getUser();
    if (userError || !data.user || data.user.is_anonymous) {
      return {
        kind: "error",
        message:
          "Your reset link has expired. Request a new link and open it in this browser.",
      };
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (error)
      return {
        kind: "error",
        message:
          "We couldn't update your password. Try a different password or request a fresh reset link.",
      };
  } catch {
    return {
      kind: "error",
      message: "We couldn't update your password. Please try again.",
    };
  }
  revalidatePath("/", "layout");
  redirect("/studio");
}

export async function signOut() {
  if (getSupabaseConfig()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw new Error("Could not sign out. Please try again.");
  }
  revalidatePath("/", "layout");
  redirect("/");
}
