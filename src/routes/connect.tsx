import { isWalletOnlyPreview } from "@/lib/launch-readonly-policy";
import { PreviewConnectPage } from "@/components/WalletPreviewViews";
import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/connect")({
  component: () =>
    isWalletOnlyPreview() ? (
      <PreviewConnectPage />
    ) : (
      <UnavailableFeature
        title="Assistant connection"
        detail="Unavailable · demo MCP tools and static account data were removed from the production wallet."
      />
    ),
});
