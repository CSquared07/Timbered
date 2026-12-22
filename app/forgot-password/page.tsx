import Link from "next/link";
import AuthShell from "@/components/AuthShell";
import { forgotPassword } from "@/app/auth/actions";

export const metadata = { title: "Reset your password" };

export default function Forgot({ searchParams }: { searchParams: { error?: string; sent?: string } }) {
  return (
    <AuthShell title="Reset your password" intro="Enter your email and we'll send a link to choose a new password." error={searchParams.error}
      notice={searchParams.sent ? "If that email has an account, a reset link is on its way." : undefined}>
      <form action={forgotPassword} className="form">
        <label>Email<input name="email" type="email" autoComplete="email" required /></label>
        <button className="btn">Send reset link</button>
      </form>
      <p><Link href="/login">Back to log in</Link></p>
    </AuthShell>
  );
}
