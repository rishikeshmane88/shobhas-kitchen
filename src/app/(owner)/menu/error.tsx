"use client";

import { RouteErrorCard } from "@/components/shell/RouteErrorCard";

export default function MenuError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return <RouteErrorCard error={error} retry={retry} sectionLabel="Menu Hub" />;
}
