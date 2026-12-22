import { redirect } from "next/navigation";
import AuthShell from "@/components/AuthShell";
import { resetPassword } from "@/app/auth/actions";
import { supabaseSession } from "@/lib/supabase/ssr";

export const dynamic = "force-dynamic";
export const metadata = { title: "Choose a new password" };

export default async function Reset({ searchParams }: { searchParams: { error?: string } }) {
  const { data: { user } } = await supabaseSession().auth.getUser();
  if (!user) redirect("/forgot-password?error=" + encodeURIComponent("That reset link expired. Request a new one."));
  return (
    <AuthShell title="Choose a new password" error={searchParams.error}>
      <form action={resetPassword} className="form">
        <label>New password<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label>
        <label>Confirm new password<input name="confirm" type="password" autoComplete="new-password" minLength={8} required /></label>
        <button className="btn">Save password</button>
      </form>
    </AuthShell>
  );
}
