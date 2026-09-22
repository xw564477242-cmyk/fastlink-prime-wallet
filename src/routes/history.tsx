import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/history")({
  validateSearch: (search: Record<string, unknown>): { cardId?: string } =>
    typeof search.cardId === "string" && /^[A-Za-z0-9._:-]{2,128}$/.test(search.cardId)
      ? { cardId: search.cardId }
      : {},
  head: () => ({
    meta: [
      { title: "FastLink — Transaction History" },
      { name: "description", content: "Card history is not connected in this Sandbox build." },
    ],
  }),
  component: HistoryPage,
});

export function HistoryPage() {
  return (
    <UnavailableFeature
      title="卡片流水暂未接入"
      detail="SANDBOX 卡片流水暂未接入。此页面不会查询或提交卡片数据。"
    />
  );
}
