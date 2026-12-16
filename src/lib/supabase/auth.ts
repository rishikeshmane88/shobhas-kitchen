import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export interface AuthenticatedOwner {
  userId: string;
  email: string;
  displayName: string;
}

/**
 * Verifies the active Supabase session using server-side `getUser()` and
 * ensures the authenticated email is listed in `public.allowed_owners`.
 */
export async function requireOwner(): Promise<AuthenticatedOwner> {
  await io();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    redirect("/login");
  }

  const normalizedEmail = user.email.trim().toLowerCase();
  const { data: ownerRow, error: ownerErr } = await supabase
    .from("allowed_owners")
    .select("email, display_name")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (ownerErr || !ownerRow) {
    await supabase.auth.signOut();
    redirect("/login?error=unauthorized");
  }

  return {
    userId: user.id,
    email: ownerRow.email,
    displayName: ownerRow.display_name,
  };
}
