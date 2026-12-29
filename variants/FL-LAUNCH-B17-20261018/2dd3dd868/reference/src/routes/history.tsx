import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  ChevronLeft,
  CreditCard,
  Gift,
  Loader2,
  Receipt,
  RefreshCw,
  Repeat,
  RotateCcw,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { useLang } from "@/lib/i18n";
import { HISTORY_CONFIG } from "@/config/app.config";
import { formatAmount } from "@/lib/decimal";
import { historyData, type LedgerGroup, type LedgerRow, type LedgerType } from "@/lib/data-source";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 交易流水" },
      { name: "description", content: "统一交易流水，Cursor 分页加载更多，记录不合并。" },
      { property: "og:title", content: "FastLink Prime — 交易流水" },
      { property: "og:description", content: "卡充值、卡消费、链上充提、兑换记录独立展示。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HistoryPage,
});

/** 筛选按分组，不再逐类型平铺（W2） */
const GROUPS: LedgerGroup[] = ["all", "chain", "card", "flow", "fees"];

const ICONS: Record<LedgerType, typeof Repeat> = {
  chain_deposit: ArrowDownLeft,
  chain_withdraw: ArrowUpRight,
  transfer: ArrowLeftRight,
  convert: Repeat,
  card_topup: RefreshCw,
  card_auth: CreditCard,
  card_settle: CreditCard,
  refund: Undo2,
  fee: Receipt,
  monthly_fee: Receipt,
  atm_withdrawal: Banknote,
  referral_commission: Gift,
  commission_reversal: RotateCcw,
};


function HistoryPage() {
  const { t, lang } = useLang();
  const [group, setGroup] = useState<LedgerGroup>("all");
  const [rows, setRows] = useState<LedgerRow[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [done, setDone] = useState(false);

  const load = useCallback(
    async (nextCursor: string | null, reset: boolean) => {
      setLoading(true);
      const page = await historyData.list({
        cursor: nextCursor,
        limit: HISTORY_CONFIG.pageSize,
        group,
      });
      setRows((prev) => (reset ? page.items : [...prev, ...page.items]));
      setCursor(page.nextCursor);
      setDone(page.nextCursor === null);
      setLoading(false);
    },
    [group],
  );


  useEffect(() => {
    setRows([]);
    setCursor(null);
    setDone(false);
    void load(null, true);
  }, [load]);

  return (
    <MobileShell>
      <StatusBar title={t("p0c.history.title")} />
      <div className="px-6 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0c.history.title")}</h1>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {t("p0c.history.subtitle")}
        </p>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto px-6 pb-1">
        {GROUPS.map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all active:scale-95 ${
              g === group
                ? "bg-primary/20 text-primary ring-1 ring-primary/50"
                : "bg-surface/60 text-muted-foreground"
            }`}
          >
            {t(`p0c.history.group.${g}`)}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2 px-6 pb-10">
        {rows.map((row) => {
          const Icon = ICONS[row.type];
          return (
            <div key={row.id} className="flex items-start gap-3 rounded-2xl bg-surface p-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted">
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{row.title}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {t(`p0c.history.${row.type}`)} · {row.subtitle}
                </p>
                {row.feeAmount && (
                  <p translate="no" className="truncate text-[10px] text-muted-foreground">
                    {t("p0c.history.fee")}: {formatAmount(row.feeAmount)} {row.feeCurrency}
                  </p>
                )}
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground/70">
                  {new Date(row.occurredAt).toLocaleString(lang)} ·{" "}
                  {row.backend_ref_id
                    ? t("p0c.history.ref", { id: row.backend_ref_id })
                    : t("p0c.history.refPending")}
                  {row.relatedId ? ` · ${t("p0c.history.related", { id: row.relatedId })}` : ""}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p
                  translate="no"
                  className={`text-sm font-semibold tabular-nums ${
                    row.direction === "in" ? "text-primary" : "text-foreground"
                  }`}
                >
                  {row.direction === "in" ? "+" : "−"}
                  {formatAmount(row.amount)} {row.currency}
                </p>

                <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                  {t(`status.${row.status}`)}
                </p>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="grid h-20 place-items-center">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        )}

        {!loading && rows.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">
            {t("p0c.history.empty")}
          </div>
        )}

        {!loading && rows.length > 0 && (
          done ? (
            <p className="py-4 text-center text-[11px] text-muted-foreground">
              {t("p0c.history.end")}
            </p>
          ) : (
            <button
              onClick={() => void load(cursor, false)}
              className="w-full rounded-2xl border border-border/60 bg-surface/60 py-3 text-sm font-semibold"
            >
              {t("p0c.history.loadMore")}
            </button>
          )
        )}
      </div>
    </MobileShell>
  );
}

