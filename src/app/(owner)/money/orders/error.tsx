"use client";

import { RouteErrorCard } from "@/components/shell/RouteErrorCard";

export default function PartyOrdersError({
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
      sectionLabel="Party & Bulk Orders"
    />
  );
}
