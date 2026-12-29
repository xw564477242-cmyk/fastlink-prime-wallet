import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, CreditCard, Loader2, Plus, Snowflake, Sparkles, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { useLang } from "@/lib/i18n";
import { formatAmount } from "@/lib/decimal";
import { maskCardNumber } from "@/lib/mask";
import { cardIssuingData, type IssuedCard } from "@/lib/data-source";


export const Route = createFileRoute("/cards/")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 我的卡片" },
      { name: "description", content: "FastLink Prime 卡片列表：虚拟卡与实体卡状态、余额与冻结管理。" },
      { property: "og:title", content: "FastLink Prime — 我的卡片" },
      { property: "og:description", content: "查看名下全部卡片，支持冻结与解冻操作。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CardListPage,
});

const STATUS_STYLE: Record<IssuedCard["status"], string> = {
  active: "bg-primary/15 text-primary",
  frozen: "bg-accent/15 text-accent",
  lost: "bg-destructive/15 text-destructive",
};

function CardListPage() {
  const { t } = useLang();
  const [rows, setRows] = useState<IssuedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void cardIssuingData.listCards().then((data) => {
      if (cancelled) return;
      setRows(data);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggleFrozen = async (card: IssuedCard) => {
    if (card.status === "lost") return;
    setBusyId(card.id);
    const next = await cardIssuingData.setStatus(
      card.id,
      card.status === "frozen" ? "active" : "frozen",
    );
    if (next) setRows((prev) => prev.map((r) => (r.id === next.id ? next : r)));
    setBusyId(null);
  };

  return (
    <MobileShell>
      <StatusBar title={t("p1.cards.title")} />
      <div className="px-6 pt-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold">{t("p1.cards.title")}</h1>
            <p className="mt-1 text-xs text-muted-foreground">{t("p1.cards.subtitle")}</p>
          </div>
          <Link
            to="/cards/apply"
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary/15 px-3 py-1.5 text-[11px] font-semibold text-primary"
          >
            <Plus className="h-3.5 w-3.5" /> {t("p1.cards.apply")}
          </Link>
        </div>
      </div>

      {loading && (
        <div className="mx-6 mt-5 flex items-center gap-2 rounded-2xl bg-surface p-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> {t("p1.cards.loading")}
        </div>
      )}

      <div className="mx-6 mt-4 space-y-3 pb-6">
        {!loading && rows.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">
            {t("p1.cards.empty")}
          </div>
        )}

        {rows.map((card) => {
          const Icon = card.type === "virtual" ? Sparkles : CreditCard;
          return (
            <div key={card.id} className="rounded-3xl bg-gradient-card p-5 shadow-card">
              <Link
                to="/cards/$cardId"
                params={{ cardId: card.id }}
                className="flex items-center gap-4"
              >
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold">{card.alias}</p>
                    <span className="rounded-full bg-surface/80 px-2 py-0.5 text-[9px] font-semibold text-muted-foreground">
                      {card.type === "virtual" ? t("p1.cards.virtual") : t("p1.cards.physical")}
                    </span>
                  </div>
                  <p translate="no" className="mt-1 font-mono text-[11px] text-muted-foreground">
                    {maskCardNumber(card.last4)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {t("p1.cards.expiry")} {card.expiry}
                  </p>
                </div>
                <div className="text-right">
                  <p translate="no" className="text-sm font-semibold tabular-nums">
                    {formatAmount(card.balance)}
                  </p>
                  <p className="text-[10px] text-muted-foreground">{card.currency}</p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>

              <div className="mt-4 flex items-center justify-between">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[card.status]}`}
                >
                  {t(`p1.cards.status.${card.status}`)}
                </span>
                <button
                  disabled={busyId === card.id || card.status === "lost"}
                  onClick={() => void toggleFrozen(card)}
                  className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-surface/60 px-3 py-1.5 text-[11px] font-semibold disabled:opacity-40"
                >
                  {card.status === "frozen" ? (
                    <>
                      <Sun className="h-3.5 w-3.5" /> {t("p1.cards.unfreeze")}
                    </>
                  ) : (
                    <>
                      <Snowflake className="h-3.5 w-3.5" /> {t("p1.cards.freeze")}
                    </>
                  )}
                </button>
              </div>

              {card.status !== "active" && (
                <p className="mt-3 rounded-2xl border border-accent/30 bg-accent/10 p-3 text-[10px] leading-relaxed text-accent">
                  {card.status === "lost"
                    ? t("p1.cards.lostTopUpDesc")
                    : t("p1.cards.frozenTopUpDesc")}
                </p>
              )}
            </div>

          );
        })}
      </div>
    </MobileShell>

  );
}

