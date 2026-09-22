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
  RefreshCw,
} from "lucide-react";
import { useState } from "react";
import { useLang } from "@/lib/i18n";
import { useBackendSession } from "@/lib/backend-session";
import { useHomeWalletBalances } from "@/hooks/use-home-wallet-balances";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FastLink — Home" },
      { name: "description", content: "FastLink wallet connected to Railway Backend." },
    ],
  }),
  component: HomePage,
});

export function HomePage() {
  const [hidden, setHidden] = useState(false);
  const { t } = useLang();
  const { session, invalidate } = useBackendSession();
  const walletBalances = useHomeWalletBalances(session, invalidate);

  const actions = [
    { icon: ArrowDownToLine, label: t("home.deposit"), href: "/deposit" as const },
    { icon: ArrowUpFromLine, label: t("home.withdraw"), href: "/withdraw" as const },
    { icon: ArrowLeftRight, label: t("home.convert"), href: null },
    { icon: QrCode, label: t("home.pay"), href: "/pay" as const },
    { icon: Send, label: t("home.transfer"), href: null },
    { icon: CreditCard, label: t("home.cards"), href: "/cards" as const },
  ];

  return (
    <MobileShell>
      <StatusBar />
      <div className="flex items-center justify-between px-6 pt-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-gradient-primary font-bold text-primary-foreground shadow-glow">
            FL
          </div>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{t("home.welcome")}</p>
            <p translate="no" className="truncate text-sm font-semibold">
              {session?.actorId ?? "Unavailable"}
            </p>
          </div>
        </div>
        <button className="relative grid h-11 w-11 place-items-center rounded-full bg-surface">
          <Bell className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-6 mt-6 overflow-hidden rounded-3xl bg-gradient-card p-6 shadow-card">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            {t("home.totalBalance")}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Refresh Wallet balances"
              onClick={walletBalances.refresh}
              disabled={!walletBalances.canRefresh}
              className="text-muted-foreground disabled:opacity-40"
            >
              <RefreshCw className={`h-4 w-4 ${walletBalances.refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              aria-label={hidden ? "Show Wallet balances" : "Hide Wallet balances"}
              onClick={() => setHidden((value) => !value)}
              className="text-muted-foreground"
            >
              {hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div
          className="mt-3 max-h-40 space-y-1 overflow-y-auto font-display text-3xl font-bold tracking-tight"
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
            <p>Unavailable</p>
          )}
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          Authenticated Wallet balances are shown per asset without cross-currency aggregation.
        </p>
        {walletBalances.loading && (
          <p className="mt-2 flex items-center gap-2 text-[10px] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading Wallet balances
          </p>
        )}
        {!walletBalances.loading && walletBalances.error && (
          <p className="mt-2 text-[10px] text-destructive">
            {walletBalances.error} · No stale Wallet balance displayed.
          </p>
        )}
        {walletBalances.refreshError && (
          <p className="mt-2 text-[10px] text-destructive">
            {walletBalances.refreshError} · Existing verified balances kept.
          </p>
        )}
        <div className="mt-5 grid grid-cols-3 gap-2">
          <MiniStat
            to="/assets/digital"
            label={t("home.digital")}
            value={hidden ? "••••" : "Unavailable"}
          />
          <MiniStat
            to="/assets/fiat"
            label={t("home.fiat")}
            value={hidden ? "••••" : "Unavailable"}
          />
          <MiniStat to="/assets/cards" label={t("home.card")} value="暂未接入" tone="accent" />
        </div>
      </div>

      <div className="mx-6 mt-6 grid grid-cols-3 gap-2">
        {actions.map((action) => {
          const content = (
            <>
              <div className="grid h-10 w-10 place-items-center rounded-full bg-primary/15 text-primary">
                <action.icon className="h-5 w-5" />
              </div>
              <span className="text-[11px] font-medium">{action.label}</span>
              {!action.href && <span className="text-[9px] text-muted-foreground">暂不可用</span>}
            </>
          );

          return action.href ? (
            <Link
              key={action.label}
              to={action.href}
              className="flex flex-col items-center gap-2 rounded-2xl bg-surface py-4 transition-transform active:scale-95"
            >
              {content}
            </Link>
          ) : (
            <div
              key={action.label}
              aria-disabled="true"
              className="flex cursor-not-allowed flex-col items-center gap-2 rounded-2xl bg-surface py-4 opacity-55"
            >
              {content}
            </div>
          );
        })}
      </div>

      <div className="mx-6 mt-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold">{t("home.recent")}</h3>
          <Link to="/history" className="text-xs text-primary">
            {t("home.seeAll")}
          </Link>
        </div>
        <div className="mt-3 rounded-2xl border border-dashed border-border/60 p-6 text-center text-xs text-muted-foreground">
          卡片流水暂未接入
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
  to: "/assets/digital" | "/assets/fiat" | "/assets/cards";
  label: string;
  value: string;
  tone?: "accent";
}) {
  return (
    <Link to={to} className="group rounded-2xl bg-background/40 p-3 text-left backdrop-blur">
      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p
        translate="no"
        className={`mt-1 break-words font-display text-xs font-semibold tabular-nums ${tone === "accent" ? "text-accent" : ""}`}
      >
        {value}
      </p>
    </Link>
  );
}
