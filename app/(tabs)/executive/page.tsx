import { ExecutiveGate } from "@/components/executive/ExecutiveGate";
import { PlaceholderPage } from "@/components/shell/PlaceholderPage";

export default function ExecutivePage() {
  return (
    <ExecutiveGate>
      <PlaceholderPage
        tabNumber={6}
        title="Executive P&L, Payables & Overheads"
        description="Owner-only payroll cycles with backlog status, rent/MSEDCL/19kg LPG overhead alerts, and multi-branch P&L."
      />
    </ExecutiveGate>
  );
}
