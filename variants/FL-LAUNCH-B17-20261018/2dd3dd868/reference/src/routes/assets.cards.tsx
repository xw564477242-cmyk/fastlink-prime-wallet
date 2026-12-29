import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, CreditCard, Loader2, Plane, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { useLang } from "@/lib/i18n";
import { assetData, type CardAccount } from "@/lib/data-source";

export const Route = createFileRoute("/assets/cards")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 卡账户资产" },
      { name: "description", content: "FastLink Prime 虚拟卡、实体卡与旅行卡的账户余额概览。" },
      { property: "og:title", content: "FastLink Prime — 卡账户资产" },
      { property: "og:description", content: "查看各卡片类型余额，卡片充值来源仅限钱包余额。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CardAccountsPage,
});

const TYPE_META = {
  virtual: { icon: Sparkles, labelKey: "p0b.cards.virtual" },
  physical: { icon: CreditCard, labelKey: "p0b.cards.physical" },
  travel: { icon: Plane, labelKey: "p0b.cards.travel" },
} as const;

function CardAccountsPage() {
  const { t } = useLang();
  const [rows, setRows] = useState<CardAccount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void assetData.getCardAccounts().then((data) => {
      if (cancelled) return;
      setRows(data);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <MobileShell>
      <StatusBar title={t("p0b.cards.title")} />
      <div className="px-6 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0b.cards.title")}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("p0b.cards.subtitle")}</p>
      </div>

      <div className="mx-6 mt-4 rounded-2xl border border-border/50 bg-surface/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
        {t("p0b.walletOnlyNotice")}
      </div>

      {loading && (
        <div className="mx-6 mt-4 flex items-center gap-2 rounded-2xl bg-surface p-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Mock data
        </div>
      )}

      <div className="mx-6 mt-4 space-y-3 pb-6">
        {rows.map((card) => {
          const meta = TYPE_META[card.type];
          const Icon = meta.icon;
          return (
            <div key={card.id} className="rounded-3xl bg-gradient-card p-5 shadow-card">
              <div className="flex items-center gap-4">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{t(meta.labelKey)}</p>
                  <p translate="no" className="truncate text-[11px] text-muted-foreground">
                    {card.alias} · •••• {card.last4}
                  </p>
                </div>
                <div className="text-right">
                  <p translate="no" className="text-sm font-semibold tabular-nums">
                    {card.balance}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{card.currency}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    card.status === "active"
                      ? "bg-primary/15 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {card.status === "active" ? t("p0b.cards.active") : t("p0b.cards.frozen")}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {t("p0b.cards.fundFromWallet")}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </MobileShell>
  );
}

