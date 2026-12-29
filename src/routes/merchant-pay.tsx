import { isWalletOnlyPreview } from "@/lib/launch-readonly-policy";
import { PreviewPaymentPage } from "@/components/WalletPreviewViews";
import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/merchant-pay")({
  component: () =>
    isWalletOnlyPreview() ? (
      <PreviewPaymentPage />
    ) : (
      <UnavailableFeature title="Merchant payment" />
    ),
});
