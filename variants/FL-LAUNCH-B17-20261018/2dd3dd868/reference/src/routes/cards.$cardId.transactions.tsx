import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { useLang } from "@/lib/i18n";
import { formatAmount } from "@/lib/decimal";
import { cardIssuingData, type CardTxn } from "@/lib/data-source";
import { CARD_TXN_CONFIG } from "@/config/app.config";

export const Route = createFileRoute("/cards/$cardId/transactions")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 卡片消费记录" },
      { name: "description", content: "卡片消费流水独立展示，Cursor 分页，不与钱包链上交易合并。" },
      { property: "og:title", content: "FastLink Prime — 卡片消费记录" },
      { property: "og:description", content: "卡片消费、退款与充值记录独立分行展示。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CardTxnsPage,
});

const KIND_META = {
  spend: { icon: ArrowUpRight, sign: "-", tone: "text-foreground" },
  refund: { icon: RotateCcw, sign: "+", tone: "text-primary" },
  topup: { icon: ArrowDownLeft, sign: "+", tone: "text-primary" },
} as const;

function CardTxnsPage() {
  const { t, lang } = useLang();
  const { cardId } = Route.useParams();
  const [rows, setRows] = useState<CardTxn[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ loading: true, done: false, cursor: null as string | null });

  const loadPage = async (nextCursor: string | null, reset = false) => {
    setLoading(true);
    stateRef.current.loading = true;
    const page = await cardIssuingData.listTxns({
      cardId,
      cursor: nextCursor,
      limit: CARD_TXN_CONFIG.pageSize,
    });
    setRows((prev) => (reset ? page.items : [...prev, ...page.items]));
    setCursor(page.nextCursor);
    setDone(!page.nextCursor);
    setLoading(false);
    stateRef.current = { loading: false, done: !page.nextCursor, cursor: page.nextCursor };
  };

  useEffect(() => {
    setRows([]);
    setCursor(null);
    setDone(false);
    stateRef.current = { loading: true, done: false, cursor: null };
    void loadPage(null, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);

  /** 滚动到底部自动加载下一页（Cursor 分页，无页码） */
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        const s = stateRef.current;
        if (s.loading || s.done) return;
        void loadPage(s.cursor);
      },
      { rootMargin: "120px" },
    );
    io.observe(node);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);


  return (
    <MobileShell hideNav>
      <StatusBar title={t("p1.cards.txns")} />
      <div className="px-6 pt-2">
        <Link
          to="/cards/$cardId"
          params={{ cardId }}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground"
        >
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p1.cards.txns")}</h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {t("p1.cards.txnsSubtitle")}
        </p>
      </div>

      <div className="mx-6 mt-4 space-y-2 pb-8">
        {rows.map((row) => {
          const meta = KIND_META[row.kind];
          const Icon = meta.icon;
          return (
            <div key={row.id} className="flex items-center gap-3 rounded-2xl bg-surface p-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted">
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium">{row.merchant}</p>
                  <span className="shrink-0 rounded-full bg-surface/80 px-2 py-0.5 text-[9px] font-semibold text-muted-foreground">
                    {t(`p1.cards.kind.${row.kind}`)}
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {row.category} · {new Date(row.occurredAt).toLocaleString(lang)}
                </p>
                <p className="mt-0.5 truncate text-[9px] text-muted-foreground/70">
                  {row.backend_ref_id
                    ? t("p0c.history.ref", { id: row.backend_ref_id })
                    : t("p0c.history.refPending")}
                </p>
              </div>
              <div className="text-right">
                <p translate="no" className={`text-sm font-semibold tabular-nums ${meta.tone}`}>
                  {meta.sign}
                  {formatAmount(row.amount)}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {row.currency} · {t(`status.${row.status}`)}
                </p>
              </div>
            </div>
          );
        })}

        {!loading && rows.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border/60 p-8 text-center text-xs text-muted-foreground">
            {t("p1.cards.noTxns")}
          </div>
        )}

        {loading && (
          <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("p1.cards.loading")}
          </div>
        )}

        {/* 滚动哨兵：进入视口自动加载下一页 */}
        <div ref={sentinelRef} className="h-px w-full" />

        {!loading && !done && (
          <button
            onClick={() => void loadPage(cursor)}
            className="w-full rounded-2xl border border-border/60 bg-surface/60 py-3 text-sm font-semibold active:scale-95"
          >
            {t("p1.cards.loadMore")}
          </button>
        )}


        {!loading && done && rows.length > 0 && (
          <p className="py-3 text-center text-[11px] text-muted-foreground">{t("p1.cards.end")}</p>
        )}
      </div>
    </MobileShell>
  );
}

