import { createFileRoute, Link } from "@tanstack/react-router";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  QrCode,
  CreditCard,
  Send,
  Bell,
  Eye,
  EyeOff,
  Loader2,
  AlertTriangle,
  RefreshCw,
  History,
  ShieldCheck,
  Layers,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";
import { backendApi, type WalletCardTransaction } from "@/lib/backend-api";
import { useBackendSession } from "@/lib/backend-session";
import { useHomeWalletBalances } from "@/hooks/use-home-wallet-balances";
import { clientRequestAllowed } from "@/lib/launch-readonly-policy";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FastLink — Home" },
      { name: "description", content: "FastLink wallet connected to Railway Backend." },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [hidden, setHidden] = useState(false);
  const [transactions, setTransactions] = useState<WalletCardTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useLang();
  const { session, invalidate } = useBackendSession();
  // Presentation follows the existing request policy; this grants no new capability.
  const balancesSupported = clientRequestAllowed("/v1/wallet/balances");
  const transactionsSupported = clientRequestAllowed("/v1/cards/preview/transactions?limit=4");
  const walletBalances = useHomeWalletBalances(balancesSupported ? session : null, invalidate);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setLoading(true);
      setError(null);
      setTransactions([]);
      if (!transactionsSupported) {
        setLoading(false);
        return;
      }
      try {
        if (!session) throw new Error("Authenticated session is required");
        const { cards: rows } = await backendApi.listCards();
        const groups = await Promise.all(
          rows.map((card) => backendApi.cardTransactions(session, card.cardId, { limit: 4 })),
        );
        if (cancelled) return;
        setTransactions(
          groups
            .flatMap((page) => page.transactions)
            .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
            .slice(0, 4),
        );
      } catch (reason) {
        if (!cancelled) {
          setTransactions([]);
          setError(reason instanceof Error ? reason.message : "Railway Backend is unavailable");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, transactionsSupported]);

  const actions = [
    { icon: Layers, label: t("nav.assets"), href: "/assets/digital" as const },
    { icon: History, label: t("page.history"), href: "/history" as const },
    { icon: ShieldCheck, label: t("page.kyc"), href: "/kyc" as const },
    { icon: CreditCard, label: t("home.cards"), href: "/cards" as const },
  ];

  return (
    <MobileShell>
      <StatusBar />
      <div className="fl-page flex items-center justify-between gap-3 pt-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-gradient-primary font-bold text-primary-foreground shadow-glow">
            FL
          </div>
          <div className="min-w-0">
            <p className="fl-caption">{t("home.welcome")}</p>
            <p translate="no" className="fl-title mt-0.5 truncate">
              {session?.actorId ?? "未登录"}
            </p>
          </div>
        </div>
        <button
          aria-label="通知"
          className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-border/60 bg-surface text-muted-foreground"
        >
          <Bell className="h-5 w-5" />
        </button>
      </div>

      <div className="fl-section mx-5 overflow-hidden rounded-3xl border border-border/50 bg-gradient-card p-4 shadow-card sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="fl-label">{t("home.totalBalance")}</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="刷新余额"
              onClick={walletBalances.refresh}
              disabled={!walletBalances.canRefresh}
              className="text-muted-foreground disabled:opacity-40"
            >
              <RefreshCw className={`h-4 w-4 ${walletBalances.refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              aria-label={hidden ? "显示余额" : "隐藏余额"}
              onClick={() => setHidden((value) => !value)}
              className="text-muted-foreground"
            >
              {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div
          className="mt-3 max-h-40 space-y-1 overflow-y-auto font-display text-[1.875rem] font-semibold leading-tight tracking-tight"
          translate="no"
        >
          {hidden ? (
            <p>••••••</p>
          ) : walletBalances.accounts.length ? (
            walletBalances.accounts.map((account) => (
              <p key={account.assetCode}>
                {account.availableBalance} {account.assetCode}
              </p>
            ))
          ) : (
            <p>—</p>
          )}
        </div>
        <p className="mt-2 text-[11px] leading-4 text-muted-foreground">
          {balancesSupported
            ? "按币种显示可用余额，不进行跨币种汇总。"
            : "当前只读预览尚未接通余额，不显示金额。"}
        </p>
        {walletBalances.loading && (
          <p className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> 正在读取余额
          </p>
        )}
        {!walletBalances.loading && walletBalances.error && (
          <p className="mt-2 text-[10px] text-destructive">余额读取失败，暂不显示金额。</p>
        )}
        {walletBalances.refreshError && (
          <p className="mt-2 text-[10px] text-destructive">
            刷新失败，当前显示上次成功获取的余额。
          </p>
        )}
        {/* Owner 01a16907: supersedes the historical three-row asset navigation. */}
        <div className="asset-tile-grid mt-5" aria-label="资产分类导航">
          <MiniStat to="/assets/digital" label="数字资产" value="尚未接通" />
          <MiniStat to="/assets/fiat" label="法币钱包" value="尚未接通" />
          <MiniStat to="/cards" label="卡片余额" value="尚未接通" tone="accent" />
        </div>
      </div>

      {loading && (
        <div className="mx-6 mt-4 flex items-center gap-2 rounded-2xl bg-surface p-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> 正在读取交易记录
        </div>
      )}
      {!loading && error && (
        <div className="mx-6 mt-4 flex gap-2 rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>交易记录读取失败，暂不显示记录。</span>
        </div>
      )}

      <div className="fl-page fl-section grid grid-cols-4 gap-2.5">
        {actions.map((action) => (
          <Link
            key={action.label}
            to={action.href}
            className="flex h-[5.5rem] min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border border-border/50 bg-surface px-1 transition-transform active:scale-95"
          >
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-primary/12 text-primary">
              <action.icon className="h-5 w-5" />
            </div>
            <span className="w-full truncate text-center text-[11px] font-medium leading-4">
              {action.label}
            </span>
          </Link>
        ))}
      </div>

      <div className="fl-page fl-section">
        <div className="flex items-center justify-between">
          <h3 className="fl-title">{t("home.recent")}</h3>
          <Link to="/history" className="text-xs text-primary">
            {t("home.seeAll")}
          </Link>
        </div>
        <div className="mt-3 space-y-2">
          {transactions.map((transaction) => (
            <div
              key={transaction.id}
              className="flex items-center gap-3 rounded-2xl bg-surface p-4"
            >
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-muted text-foreground">
                <CreditCard className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{transaction.merchant}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(transaction.timestamp).toLocaleString()}
                </p>
              </div>
              <p translate="no" className="shrink-0 text-sm font-semibold tabular-nums">
                {transaction.amountMinor} {transaction.currency} minor units
              </p>
            </div>
          ))}
          {!transactionsSupported && (
            <div className="rounded-2xl border border-border/50 bg-surface p-4 text-xs leading-5 text-muted-foreground">
              当前只读预览尚未接通交易记录。卡片列表和基础详情可在卡片页查看。
            </div>
          )}
          {transactionsSupported && !loading && !error && transactions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">
              暂无返回的交易记录。
            </div>
          )}
        </div>
      </div>
    </MobileShell>
  );
}

function MiniStat({
  to,
  label,
  value,
  tone,
}: {
  to: "/assets/digital" | "/assets/fiat" | "/cards";
  label: string;
  value: string;
  tone?: "accent";
}) {
  return (
    <Link to={to} className="asset-tile group">
      <p className="asset-tile-label">{label}</p>
      <p translate="no" className="asset-tile-value">
        {value}
      </p>
      <span className={`asset-tile-link ${tone === "accent" ? "text-accent" : "text-primary"}`}>
        {to === "/cards" ? "查看卡片" : "查看明细"} <span aria-hidden="true">›</span>
      </span>
    </Link>
  );
}
