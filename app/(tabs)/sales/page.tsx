import { ActiveBranchBanner } from "@/components/sales/ActiveBranchBanner";
import { PlaceholderPage } from "@/components/shell/PlaceholderPage";

export default function SalesPage() {
  return (
    <PlaceholderPage
      tabNumber={1}
      title="Daily Sales & Register Close"
      description="Quick-tap POS keypad, split/UPI/Udhar checkout, 15:30 & 23:30 cash drawer reconciliation, and retail drinks audit."
    >
      <ActiveBranchBanner />
    </PlaceholderPage>
  );
}
