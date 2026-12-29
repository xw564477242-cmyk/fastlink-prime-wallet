import { isWalletOnlyPreview } from "@/lib/launch-readonly-policy";
import { PreviewPayPage } from "@/components/WalletPreviewViews";
import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/pay")({
  component: () =>
    isWalletOnlyPreview() ? <PreviewPayPage /> : <UnavailableFeature title="Pay" />,
});
