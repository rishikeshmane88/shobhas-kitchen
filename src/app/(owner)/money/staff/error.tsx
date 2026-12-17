"use client";

import { RouteErrorCard } from "@/components/shell/RouteErrorCard";

export default function StaffPayrollError({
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
      sectionLabel="Staff Attendance & Payroll"
    />
  );
}
