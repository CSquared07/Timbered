import Link from "next/link";
import AuthShell from "@/components/AuthShell";

export const metadata = { title: "Check your email" };

export default function CheckEmail() {
  return (
    <AuthShell title="Check your email" notice="We sent a confirmation link. Open it to finish creating your account.">
      <p>It can take a few minutes, and it may land in spam. Once you've confirmed, you can <Link href="/login">log in</Link>.</p>
    </AuthShell>
  );
}
