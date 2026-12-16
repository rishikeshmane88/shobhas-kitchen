import { Suspense } from "react";
import { UtensilsCrossed } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { LoginForm } from "@/features/auth/LoginForm";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError =
    params.error === "unauthorized"
      ? "Access denied: only allowlisted owners can access Shobha's Kitchen."
      : undefined;

  return <LoginForm initialError={initialError} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#F7F5F0] px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl border border-[#D3E4DC] bg-[#EBF3EF] text-[#1F4D3A]">
            <UtensilsCrossed
              className="h-6 w-6"
              strokeWidth={1.6}
              aria-hidden="true"
            />
          </div>
          <h1 className="font-serif mt-4 text-[28px] font-semibold leading-tight tracking-tight text-[#1C1917]">
            Shobha&apos;s Kitchen
          </h1>
          <p className="mt-1.5 text-xs font-medium uppercase tracking-[0.09em] text-[#6B655D]">
            Owner Intelligence · Shop 69 &amp; 118
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            <Suspense
              fallback={
                <div className="h-48 animate-pulse rounded-xl bg-[#EFECE4]" />
              }
            >
              <LoginContent searchParams={searchParams} />
            </Suspense>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
