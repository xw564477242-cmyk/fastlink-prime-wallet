import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, ChevronLeft, Coins, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { useLang } from "@/lib/i18n";
import { assetData, type DigitalAsset } from "@/lib/data-source";

export const Route = createFileRoute("/assets/digital")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 数字资产" },
      { name: "description", content: "FastLink Prime 钱包数字资产余额、冻结金额与支持公链。" },
      { property: "og:title", content: "FastLink Prime — 数字资产" },
      { property: "og:description", content: "查看链上资产余额并发起充值、提现与兑换。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DigitalAssetsPage,
});

function DigitalAssetsPage() {
  const { t } = useLang();
  const [rows, setRows] = useState<DigitalAsset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void assetData.getDigitalAssets().then((data) => {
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
      <StatusBar title={t("p0b.digital.title")} />
      <div className="px-6 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0b.digital.title")}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("p0b.digital.subtitle")}</p>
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
        {rows.map((asset) => (
          <div key={asset.symbol} className="rounded-3xl bg-gradient-card p-5 shadow-card">
            <div className="flex items-center gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                <Coins className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{asset.symbol}</p>
                <p className="truncate text-[11px] text-muted-foreground">{asset.name}</p>
              </div>
              <div className="text-right">
                <p translate="no" className="text-sm font-semibold tabular-nums">
                  {asset.balance}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {t("p0b.valueUsd")} {asset.valueUsd}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-xl bg-surface/60 px-3 py-2">
                <span className="text-muted-foreground">{t("p0b.available")}</span>
                <p translate="no" className="font-semibold tabular-nums">
                  {asset.balance}
                </p>
              </div>
              <div className="rounded-xl bg-surface/60 px-3 py-2">
                <span className="text-muted-foreground">{t("p0b.frozen")}</span>
                <p translate="no" className="font-semibold tabular-nums">
                  {asset.frozen}
                </p>
              </div>
            </div>

            <p className="mt-3 text-[10px] text-muted-foreground">
              {t("p0b.digital.networks")}: {asset.chains.join(" · ")}
            </p>

            <div className="mt-4 grid grid-cols-3 gap-2">
              <Link
                to="/deposit"
                className="flex flex-col items-center gap-1 rounded-2xl bg-surface/60 py-3 text-[11px] font-medium transition-all hover:bg-surface active:scale-95"
              >
                <ArrowDownToLine className="h-4 w-4 text-primary" />
                {t("p0b.action.deposit")}
              </Link>
              <Link
                to="/withdraw"
                className="flex flex-col items-center gap-1 rounded-2xl bg-surface/60 py-3 text-[11px] font-medium transition-all hover:bg-surface active:scale-95"
              >
                <ArrowUpFromLine className="h-4 w-4 text-primary" />
                {t("p0b.action.withdraw")}
              </Link>
              <Link
                to="/convert"
                className="flex flex-col items-center gap-1 rounded-2xl bg-surface/60 py-3 text-[11px] font-medium transition-all hover:bg-surface active:scale-95"
              >
                <ArrowLeftRight className="h-4 w-4 text-primary" />
                {t("p0b.action.convert")}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </MobileShell>
  );
}

