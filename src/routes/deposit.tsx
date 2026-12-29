import { isWalletOnlyPreview } from "@/lib/launch-readonly-policy";
import { PreviewDepositPage } from "@/components/WalletPreviewViews";
import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/deposit")({
  component: () =>
    isWalletOnlyPreview() ? <PreviewDepositPage /> : <UnavailableFeature title="Deposit" />,
});
