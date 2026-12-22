"use server";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";
import { EMAIL_RE, safeNext, siteUrl } from "@/lib/auth";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const back = (path: string, error: string, next?: string) =>
  redirect(`${path}?error=${encodeURIComponent(error)}${next ? `&next=${encodeURIComponent(next)}` : ""}`);

export async function signUp(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (!EMAIL_RE.test(email)) back("/signup", "Enter a valid email address.");
  if (password.length < 8) back("/signup", "Use a password with at least 8 characters.");
  if (password !== confirm) back("/signup", "The two passwords don't match.");
  const supabase = supabaseSession();
  const { data, error } = await supabase.auth.signUp({
    email, password, options: { emailRedirectTo: `${siteUrl()}/auth/callback?next=/account` },
  });
  if (error) back("/signup", error.message.toLowerCase().includes("password") ? error.message : "We couldn't create that account. Try again in a minute.");
  if (data.session) redirect("/account"); // email confirmation is switched off in Supabase
  redirect("/check-email");
}

export async function logIn(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(str(formData, "next"));
  if (!EMAIL_RE.test(email) || !password) back("/login", "Enter your email and password.", next);
  const supabase = supabaseSession();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    const unconfirmed = error.message.toLowerCase().includes("not confirmed");
    back("/login", unconfirmed ? "Confirm your email first. Check your inbox for the link we sent." : "That email and password don't match.", next);
  }
  redirect(next);
}

export async function logOut() {
  await supabaseSession().auth.signOut();
  redirect("/");
}

export async function forgotPassword(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  if (!EMAIL_RE.test(email)) back("/forgot-password", "Enter a valid email address.");
  await supabaseSession().auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/callback?next=/reset-password` });
  redirect("/forgot-password?sent=1"); // same message whether or not the email has an account
}

export async function resetPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) back("/reset-password", "Use a password with at least 8 characters.");
  if (password !== confirm) back("/reset-password", "The two passwords don't match.");
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) back("/forgot-password", "That reset link expired. Request a new one.");
  const { error } = await supabase.auth.updateUser({ password });
  if (error) back("/reset-password", error.message);
  redirect("/account?saved=password");
}
