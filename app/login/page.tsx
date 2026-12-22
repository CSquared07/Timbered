import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { logIn } from "@/app/auth/actions";
import { safeNext } from "@/lib/auth";

export const metadata = { title: "Log in" };

export default function Login({ searchParams }: { searchParams: { error?: string; next?: string } }) {
  return (
    <AuthShell title="Log in" intro="Welcome back." error={searchParams.error}>
      <form action={logIn} className="form">
        <input type="hidden" name="next" value={safeNext(searchParams.next)} />
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <button className="btn">Log in</button>
      </form>
      <p><Link href="/forgot-password">Forgot your password?</Link></p>
      <p>New here? <Link href="/signup">Create an account</Link></p>
    </AuthShell>
  );
}
