"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const LoginSchema = z.object({
  email: z.string().trim().email("Enter a valid owner email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export interface LoginState {
  error?: string;
}

export async function signInAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email.toLowerCase(),
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  const { data: ownerRow } = await supabase
    .from("allowed_owners")
    .select("email")
    .eq("email", parsed.data.email.toLowerCase())
    .maybeSingle();

  if (!ownerRow) {
    await supabase.auth.signOut();
    return {
      error: "Access denied: this email is not in allowed_owners.",
    };
  }

  redirect("/command");
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
