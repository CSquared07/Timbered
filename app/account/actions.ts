"use server";
import { redirect } from "next/navigation";
import { supabaseSession } from "@/lib/supabase/ssr";

const EXPERIENCE = ["beginner", "intermediate", "advanced", "expert"];

export async function saveProfile(formData: FormData) {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const display = String(formData.get("display_name") ?? "").trim().slice(0, 60);
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 500);
  const exp = String(formData.get("experience") ?? "");
  const fail = (m: string) => redirect(`/account?error=${encodeURIComponent(m)}`);
  if (!/^[a-z0-9_]{3,24}$/.test(username)) fail("Usernames are 3 to 24 characters: lowercase letters, numbers and underscores.");
  const { error } = await supabase.from("profiles").update({
    username, display_name: display || null, bio: bio || null, experience: EXPERIENCE.includes(exp) ? exp : null,
  }).eq("id", user.id);
  if (error) fail(error.code === "23505" ? "That username is taken. Try another." : "We couldn't save your profile. Try again.");
  redirect("/account?saved=profile");
}
