"use client";

import { RouteErrorCard } from "@/components/shell/RouteErrorCard";

export default function CustomerUdharError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <RouteErrorCard
      error={error}
      retry={retry}
      sectionLabel="Customer Udhar Ledger"
    />
  );
}
