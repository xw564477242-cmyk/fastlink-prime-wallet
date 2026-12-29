import { isWalletOnlyPreview } from "@/lib/launch-readonly-policy";
import { PreviewWithdrawPage } from "@/components/WalletPreviewViews";
import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/withdraw")({
  component: () =>
    isWalletOnlyPreview() ? <PreviewWithdrawPage /> : <UnavailableFeature title="Withdrawal" />,
});
