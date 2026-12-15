import type { ReactNode } from "react";

interface PlaceholderPageProps {
  tabNumber: number;
  title: string;
  description: string;
  children?: ReactNode;
}

export function PlaceholderPage({
  tabNumber,
  title,
  description,
  children,
}: PlaceholderPageProps) {
  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Tab {tabNumber}
        </p>
        <h1 className="mt-1 text-xl font-bold text-stone-900">{title}</h1>
        <p className="mt-2 text-sm text-stone-600">{description}</p>
        <div className="mt-4 inline-flex items-center rounded-lg border border-dashed border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-stone-600">
          Coming in Phase 1
        </div>
      </div>
      {children}
    </section>
  );
}
