import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { saveProfile } from "./actions";
import { supabaseSession } from "@/lib/supabase/ssr";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your account" };

export default async function Account({ searchParams }: { searchParams: { error?: string; saved?: string } }) {
  const supabase = supabaseSession();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account");
  const { data: p } = await supabase.from("profiles").select("username,display_name,bio,experience").eq("id", user.id).maybeSingle();
  const notice = searchParams.saved === "password" ? "Password updated." : searchParams.saved ? "Profile saved." : undefined;
  return (
    <AuthShell title="Your account" intro={`Signed in as ${user.email}`} error={searchParams.error} notice={notice}>
      <form action={saveProfile} className="form">
        <label>Username<input name="username" defaultValue={p?.username ?? ""} maxLength={30} required /><small>Public. Letters, numbers and underscores only, 3 to 24 characters. Capitals are converted to lowercase.</small></label>
        <label>Display name<input name="display_name" defaultValue={p?.display_name ?? ""} maxLength={60} /></label>
        <label>Experience
          <select name="experience" defaultValue={p?.experience ?? ""}>
            <option value="">Not set</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option><option value="expert">Expert</option>
          </select>
        </label>
        <label>About you<textarea name="bio" rows={4} maxLength={500} defaultValue={p?.bio ?? ""} /></label>
        <button className="btn">Save profile</button>
      </form>
      <p style={{ marginTop: 24 }}><a href="/reset-password">Change password</a></p>
    </AuthShell>
  );
}
