import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { signUp } from "@/app/auth/actions";

export const metadata = { title: "Create an account" };

export default function Signup({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <AuthShell title="Create an account" intro="Save projects and keep a private workshop of the lumber and tools you own." error={searchParams.error}>
      <form action={signUp} className="form">
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} required /><small>At least 8 characters.</small></label>
        <label>Confirm password<input name="confirm" type="password" autoComplete="new-password" minLength={8} required /></label>
        <button className="btn">Create account</button>
      </form>
      <p>Already have an account? <Link href="/login">Log in</Link></p>
    </AuthShell>
  );
}
