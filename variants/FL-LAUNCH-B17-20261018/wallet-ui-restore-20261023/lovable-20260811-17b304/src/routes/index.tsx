import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  Bell,
  Eye,
  EyeOff,
  Loader2,
  AlertTriangle,
  Coins,
  Landmark,
  CreditCard,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,

} from "lucide-react";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { formatAmount } from "@/lib/decimal";
import { walletData, type ActivityItem, type HomeSummary } from "@/lib/data-source";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 全球 USDT 钱包" },
      {
        name: "description",
        content: "FastLink Prime 钱包首页：总资产、数字资产、法币钱包、卡片余额与最近交易。",
      },
      { property: "og:title", content: "FastLink Prime — 全球 USDT 钱包" },
      {
        property: "og:description",
        content: "查看总资产聚合、快捷充值提现兑换转账与最近交易记录。",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

const BUCKET_META = {
  digital: { icon: Coins, to: "/assets/digital", key: "home.entry.digital" },
  fiat: { icon: Landmark, to: "/assets/fiat", key: "home.entry.fiat" },
  card: { icon: CreditCard, to: "/assets/cards", key: "home.entry.card" },
} as const;

function HomePage() {
  const [hidden, setHidden] = useState(false);
  const [summary, setSummary] = useState<HomeSummary | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useLang();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      try {
        const [s, a] = await Promise.all([
          walletData.getHomeSummary(),
          walletData.getRecentActivity(4),
        ]);
        if (cancelled) return;
        setSummary(s);
        setActivity(a);
      } catch (reason) {
        if (!cancelled) setError(reason instanceof Error ? reason.message : "Unavailable");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const actions = [
    { icon: ArrowDownToLine, label: t("home.deposit"), href: "/deposit" as const },
    { icon: ArrowUpFromLine, label: t("home.withdraw"), href: "/withdraw" as const },
    { icon: ArrowLeftRight, label: t("home.convert"), href: "/convert" as const },
    { icon: CreditCard, label: t("nav.cards"), href: "/cards" as const },
  ];


  return (
    <MobileShell>
      <StatusBar />
      <div className="fl-page flex items-center justify-between pt-3">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-gradient-primary text-sm font-bold text-primary-foreground shadow-glow">
            FL
          </div>
          <div className="min-w-0">
            <p className="fl-caption">{t("home.welcome")}</p>
            <p translate="no" className="mt-0.5 flex items-center gap-2 truncate fl-title">
              {summary?.actorName ?? "—"}
              {summary && (
                <span className="rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold leading-4 text-primary">
                  {t("kyc.level")} {summary.kycLevel}
                </span>
              )}
            </p>
          </div>
        </div>
        <button
          aria-label="Notifications"
          className="relative grid h-11 w-11 place-items-center rounded-2xl border border-border/60 bg-surface text-muted-foreground transition-colors hover:text-foreground"
        >
          <Bell className="h-5 w-5" />
        </button>
      </div>

      {/* 总资产：由后端聚合下发，前端不做求和计算；下方三类资产包含在同一灰框内 */}
      <div className="fl-section mx-5 overflow-hidden rounded-3xl border border-border/50 bg-gradient-card shadow-card">
        <div className="px-5 py-6">
          <div className="flex items-center justify-between">
            <p className="fl-label">{t("home.totalBalance")}</p>
            <button
              aria-label="Toggle balance"
              onClick={() => setHidden((value) => !value)}
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <div
            className="mt-3 flex items-baseline gap-2 font-display text-[1.875rem] font-semibold leading-tight tracking-[-0.01em]"
            translate="no"
          >
            <span>{hidden ? "••••••" : summary ? `${summary.totalAssets.amount}` : "—"}</span>
            {!hidden && summary && (
              <span className="text-sm font-medium text-muted-foreground">
                {summary.totalAssets.currency}
              </span>
            )}
          </div>
          <p className="mt-2.5 text-[10px] leading-4 text-muted-foreground/60">
            {summary
              ? t("home.asOf", { time: new Date(summary.totalAssets.asOf).toLocaleString() })
              : ""}
          </p>
        </div>

        {/* 资产三键导航（包含在同一灰框内） */}
        <div className="space-y-2 border-t border-border/30 bg-surface/40 p-3">
          {(summary?.buckets ?? []).map((bucket) => {
            const meta = BUCKET_META[bucket.key];
            const Icon = meta.icon;
            return (
              <Link
                key={bucket.key}
                to={meta.to}
                className="fl-row flex items-center gap-3 bg-surface/60 transition-colors hover:bg-surface active:scale-[0.99]"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
                  <Icon className="h-[1.125rem] w-[1.125rem]" />
                </div>
                <span className="flex-1 truncate fl-body font-medium">{t(meta.key)}</span>
                <span className="text-right">
                  <span translate="no" className="block fl-body font-semibold tabular-nums">
                    {hidden ? "••••" : bucket.displayAmount}
                  </span>
                  <span className="block text-[10px] leading-4 text-muted-foreground/70">
                    {bucket.currency}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
              </Link>
            );
          })}
        </div>
      </div>

      {loading && (
        <div className="fl-page mt-3 flex items-center gap-2">
          <div className="fl-card flex w-full items-center gap-2 py-3 fl-caption">
            <Loader2 className="h-4 w-4 animate-spin" /> Mock data
          </div>
        </div>
      )}
      {!loading && error && (
        <div className="fl-page mt-3">
          <div className="flex gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* 快捷操作 */}
      <div className="fl-page fl-section">
        <h3 className="fl-title">{t("home.quick")}</h3>
        <div className="mt-3 grid grid-cols-4 gap-2.5">
          {actions.map((action) => (
            <Link
              key={action.label}
              to={action.href}
              className="flex h-[5.5rem] flex-col items-center justify-center gap-2 rounded-2xl border border-border/50 bg-surface px-1 transition-colors hover:bg-surface-elevated active:scale-95"
            >
              <div className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/12 text-primary">
                <action.icon className="h-[1.125rem] w-[1.125rem]" />
              </div>
              <span className="w-full truncate text-center text-[11px] font-medium leading-4">
                {action.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* 最近交易 */}
      <div className="fl-page fl-section">
        <div className="flex items-center justify-between">
          <h3 className="fl-title">{t("home.recent")}</h3>
          <Link
            to="/history"
            className="flex items-center gap-0.5 text-[11px] font-medium text-primary"
          >
            {t("home.seeAll")}
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-3 space-y-2">
          {activity.map((item) => (
            <div
              key={item.id}
              className="fl-row flex items-center gap-3 border border-border/50 bg-surface"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-muted">
                {item.direction === "in" ? (
                  <ArrowDownLeft className="h-[1.125rem] w-[1.125rem] text-primary" />
                ) : (
                  <ArrowUpRight className="h-[1.125rem] w-[1.125rem] text-accent" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate fl-body font-medium">{item.title}</p>
                <p className="mt-0.5 truncate text-[11px] leading-4 text-muted-foreground/70">
                  {item.subtitle} · {new Date(item.occurredAt).toLocaleString()}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p translate="no" className="fl-body font-semibold tabular-nums">
                  {item.direction === "in" ? "+" : "−"}
                  {hidden ? "••••" : `${formatAmount(item.amount)} ${item.currency}`}
                </p>
                <p
                  className={`mt-0.5 text-[10px] leading-4 ${
                    item.status === "success"
                      ? "text-primary/80"
                      : item.status === "pending"
                        ? "text-accent/80"
                        : "text-destructive/80"
                  }`}
                >
                  {t(`status.${item.status}`)}
                </p>
              </div>
            </div>
          ))}
          {!loading && !error && activity.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border/60 p-6 text-center fl-caption">
              —
            </div>
          )}
        </div>
      </div>
    </MobileShell>
  );
}


