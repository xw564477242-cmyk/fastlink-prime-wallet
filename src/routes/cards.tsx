import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/cards")({
  validateSearch: (search: Record<string, unknown>): { cardId?: string } =>
    typeof search.cardId === "string" ? { cardId: search.cardId } : {},
  head: () => ({
    meta: [
      { title: "FastLink — Card Center" },
      { name: "description", content: "Card features are not connected in this Sandbox build." },
    ],
  }),
  component: CardsPage,
});

export function CardsPage() {
  return (
    <UnavailableFeature
      title="卡片暂未接入"
      detail="SANDBOX 卡片功能暂未接入。此页面不会查询或提交卡片数据。"
    />
  );
}
