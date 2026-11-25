"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowRight, Check, CheckCircle2, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { authenticate, requestPasswordReset, updatePassword } from "@/app/login/actions";
import type { AuthState } from "@/lib/auth-state";
import type { accountDestination } from "@/lib/auth-redirect";

type AuthMode = "login" | "signup" | "forgot" | "reset";
const initialState: AuthState = { kind: "idle" };
const content = {
  login: { eyebrow: "YOUR ACCOUNT", title: "Welcome back.", description: "Sign in to manage your playlists.", submit: "Sign in" },
  signup: { eyebrow: "YOUR ACCOUNT", title: "Create an account.", description: "Save playlists and choose which ones to share.", submit: "Create your account" },
  forgot: { eyebrow: "BACK IN A MOMENT", title: "Forgot your password?", description: "We'll email you a link to choose a new one.", submit: "Send reset link" },
  reset: { eyebrow: "A FRESH START", title: "Choose a new password.", description: "Make it something only you know.", submit: "Save new password" },
} satisfies Record<AuthMode, { eyebrow: string; title: string; description: string; submit: string }>;

export function AuthForm({ mode, configured, next = "/studio", confirmationError = false, sessionExpired = false }: {
  mode: AuthMode;
  configured: boolean;
  next?: ReturnType<typeof accountDestination>;
  confirmationError?: boolean;
  sessionExpired?: boolean;
}) {
  const submit = mode === "forgot" ? requestPasswordReset : mode === "reset" ? updatePassword : authenticate;
  const [state, action, pending] = useActionState(submit, initialState);
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState("");
  const copy = content[mode];
  const creatingPassword = mode === "signup" || mode === "reset";
  const returnQuery = next === "/playlists" ? "?next=/playlists" : "";

  if (state.kind === "success") {
    return <div className="access-form-wrap">
      <span className="access-success-icon"><CheckCircle2 size={31} /></span>
      <span className="access-eyebrow">CHECK YOUR INBOX</span>
      <h1>You've got a next step.</h1>
      <p className="access-description" role="status">{state.message}</p>
      <p className="access-email-hint">Open the email link in this browser. If it doesn't arrive, check your spam folder.</p>
      <Link href={`/login${returnQuery}`} className="access-submit">Back to sign in <ArrowRight size={17} /></Link>
    </div>;
  }

  return <div className="access-form-wrap">
    <span className="access-eyebrow">{copy.eyebrow}</span>
    <h1>{copy.title}</h1>
    <p className="access-description">{copy.description}</p>
    {!configured && <p className="access-notice" role="status">Account access is being set up. Please check back soon.</p>}
    {confirmationError && <p className="access-feedback error" role="alert">This email link couldn't be verified. Open it in the browser where you requested it, or sign in if you've already confirmed your email.</p>}
    {sessionExpired && <p className="access-feedback error" role="alert">Your reset link has expired or couldn't be verified. Request a new link below.</p>}
    <form action={action} className="access-form" aria-busy={pending}>
      {(mode === "login" || mode === "signup") && <input type="hidden" name="mode" value={mode} />}
      {(mode === "login" || mode === "signup") && <input type="hidden" name="next" value={next} />}
      {mode !== "reset" && <div className="access-field">
        <label htmlFor="email">Email address</label>
        <div className="access-input-wrap"><Mail size={17} aria-hidden="true" /><input id="email" name="email" type="email" placeholder="you@example.com" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required disabled={pending} /></div>
      </div>}
      {mode !== "forgot" && <div className="access-field">
        <div className="access-label-row"><label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</label>{mode === "login" && <Link href="/forgot-password">Forgot password?</Link>}</div>
        <div className="access-input-wrap"><LockKeyhole size={17} aria-hidden="true" /><input id="password" name="password" type={visible ? "text" : "password"} placeholder={creatingPassword ? "At least 8 characters" : "Enter your password"} autoComplete={creatingPassword ? "new-password" : "current-password"} minLength={creatingPassword ? 8 : 1} maxLength={128} aria-describedby={creatingPassword ? "password-hint" : undefined} required disabled={pending} /><button type="button" className="access-password-toggle" aria-label={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(!visible)} disabled={pending}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
        {creatingPassword && <p className="access-field-hint" id="password-hint">Use at least 8 characters. A longer, unique password is best.</p>}
      </div>}
      {mode === "reset" && <div className="access-field">
        <label htmlFor="confirm-password">Confirm new password</label>
        <div className="access-input-wrap"><LockKeyhole size={17} aria-hidden="true" /><input id="confirm-password" name="confirmPassword" type={visible ? "text" : "password"} autoComplete="new-password" placeholder="Enter your new password again" minLength={8} maxLength={128} required disabled={pending} /></div>
      </div>}
      {state.kind === "error" && <p className="access-feedback error" role="alert">{state.message}</p>}
      <button type="submit" className="access-submit" disabled={!configured || pending}>{pending ? <>Please wait <LoaderCircle size={18} className="spin" /></> : <>{copy.submit}<ArrowRight size={18} /></>}</button>
    </form>
    {mode === "signup" && <p className="access-signup-note"><Check size={15} /> New playlists start private.</p>}
    <div className="access-switch">
      {mode === "login" ? <>New to Sceney? <Link href={`/signup${returnQuery}`}>Create an account <ArrowRight size={14} /></Link></> : mode === "signup" ? <>Already have an account? <Link href={`/login${returnQuery}`}>Sign in <ArrowRight size={14} /></Link></> : <Link href="/login">Back to sign in <ArrowRight size={14} /></Link>}
    </div>
  </div>;
}
