import { createFileRoute } from "@tanstack/react-router";
import { UnavailableFeature } from "@/components/UnavailableFeature";

export const Route = createFileRoute("/convert")({
  head: () => ({
    meta: [
      { title: "FastLink — FX unavailable" },
      { name: "description", content: "FX quotes are temporarily unavailable." },
    ],
  }),
  component: ConvertPage,
});

export function ConvertPage() {
  return (
    <UnavailableFeature title="Currency conversion" detail="暂不可用。当前页面不会请求 FX 报价。" />
  );
}
