import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/assets/cards")({
  head: () => ({
    meta: [
      { title: "FastLink — Card Accounts" },
      { name: "description", content: "Card accounts are not connected in this Sandbox build." },
    ],
  }),
  component: CardAccountsPage,
});

export function CardAccountsPage() {
  return (
    <UnavailableFeature
      title="卡片资产暂未接入"
      detail="SANDBOX 卡片资产暂未接入。此页面不会查询或提交卡片数据。"
    />
  );
}
