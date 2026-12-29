import { isWalletOnlyPreview } from "@/lib/launch-readonly-policy";
import { PreviewPaymentPage } from "@/components/WalletPreviewViews";
import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/card-pay")({
  component: () =>
    isWalletOnlyPreview() ? (
      <PreviewPaymentPage card />
    ) : (
      <UnavailableFeature title="Card payment" />
    ),
});
