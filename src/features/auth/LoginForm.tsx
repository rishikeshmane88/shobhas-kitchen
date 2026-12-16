"use client";

import { useActionState } from "react";
import { Lock, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInAction, type LoginState } from "@/features/auth/actions";

const initialState: LoginState = {};

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, formAction, isPending] = useActionState(
    signInAction,
    initialState,
  );

  const errorMessage = state.error ?? initialError;

  return (
    <form action={formAction} className="space-y-4">
      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-[#F4D0D0] bg-[#FDECEC] px-3.5 py-2.5 text-xs font-medium text-[#A62C2B]"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
        >
          Owner Email
        </label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="rushimane741@gmail.com"
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="password"
          className="block text-[11px] font-semibold uppercase tracking-[0.09em] text-[#6B655D]"
        >
          Password
        </label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={isPending}>
        <LogIn className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
        <span>{isPending ? "Signing in..." : "Sign In to Kitchen"}</span>
      </Button>

      <div className="flex items-center justify-center gap-1.5 pt-2 text-[11px] text-[#9C958B]">
        <Lock className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
        <span>Owner-only access · Protected by Supabase RLS</span>
      </div>
    </form>
  );
}
