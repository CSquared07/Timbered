import { NextResponse, type NextRequest } from "next/server";
import { supabaseSession } from "@/lib/supabase/ssr";
import { safeNext } from "@/lib/auth";

// Email links (confirm signup, reset password) land here with a one-time code.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  if (code) {
    const { error } = await supabaseSession().auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent("That link is invalid or has expired. Log in, or request a new one.")}`);
}
