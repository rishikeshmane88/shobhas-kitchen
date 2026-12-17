import { Suspense } from "react";
import { Flame, Leaf, MapPin } from "lucide-react";
import { ShobhasEmblem, ToranAccentRule } from "@/components/brand/ShobhasLogo";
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
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#FBF6EE] bg-[radial-gradient(ellipse_at_top,rgba(229,160,29,0.16),transparent_60%)] px-4 py-8">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-[#E8D9C3] bg-white shadow-[0_14px_38px_rgba(45,24,16,0.12)]">
        {/* Espresso Wood Wada Brand Plaque */}
        <div className="bg-[#2D1810] text-[#FBF6EE]">
          <ToranAccentRule />
          <div className="px-6 pb-6 pt-7 text-center">
            <div className="flex justify-center">
              <ShobhasEmblem
                size="xl"
                className="drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
              />
            </div>

            <p className="mt-3.5 text-xs font-semibold tracking-[0.12em] text-[#F6C343]">
              ॥ शोभा च किचन ॥
            </p>
            <h1 className="font-serif mt-1 text-[28px] font-semibold leading-tight tracking-tight text-[#FFF9F0]">
              Shobha&apos;s Kitchen
            </h1>
            <p className="mt-1 text-xs italic text-[#E8D9C3]">
              We serve authentic food with love..!
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#3E7A56]/60 bg-[#1F5E3B]/35 px-2.5 py-0.5 text-[11px] font-semibold text-[#D6F0DF]">
                <Leaf className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                <span>Shop 69 · Pure Veg</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#DF6A18]/50 bg-[#A61C1C]/45 px-2.5 py-0.5 text-[11px] font-semibold text-[#FFE4D1]">
                <Flame className="h-3 w-3" strokeWidth={1.6} aria-hidden="true" />
                <span>Shop 118 · Veg &amp; Non-Veg</span>
              </span>
            </div>

            <div className="mt-3.5 inline-flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#D9C5B2]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#E5A01D]" strokeWidth={1.6} aria-hidden="true" />
              <span>Ananta Tower, Sector 6 · Opp. Bamandongri Stn, Ulwe</span>
            </div>
          </div>
        </div>

        {/* Owner Sign-In Form */}
        <div className="p-6">
          <Suspense
            fallback={
              <div className="h-48 animate-pulse rounded-xl bg-[#F4EAD9]" />
            }
          >
            <LoginContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
