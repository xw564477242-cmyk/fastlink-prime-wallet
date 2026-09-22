import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/transfer")({
  head: () => ({
    meta: [
      { title: "FastLink — Internal transfer unavailable" },
      { name: "description", content: "Internal Wallet transfers are temporarily unavailable." },
    ],
  }),
  component: InternalWalletTransferPage,
});

export function InternalWalletTransferPage() {
  return (
    <UnavailableFeature
      title="Internal transfer"
      detail="暂不可用。当前页面不会创建或重试内部转账。"
    />
  );
}
