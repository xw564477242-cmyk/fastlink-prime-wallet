import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftRight, ChevronLeft, CreditCard, Landmark, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { useLang } from "@/lib/i18n";
import { assetData, type FiatWallet } from "@/lib/data-source";

export const Route = createFileRoute("/assets/fiat")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 法币钱包" },
      { name: "description", content: "FastLink Prime 法币钱包余额、在途金额与兑换入口。" },
      { property: "og:title", content: "FastLink Prime — 法币钱包" },
      { property: "og:description", content: "查看 USD/SGD/MYR/EUR 法币余额并发起兑换或卡片充值。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FiatWalletsPage,
});

function FiatWalletsPage() {
  const { t } = useLang();
  const [rows, setRows] = useState<FiatWallet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void assetData.getFiatWallets().then((data) => {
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
      <StatusBar title={t("p0b.fiat.title")} />
      <div className="px-6 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0b.fiat.title")}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("p0b.fiat.subtitle")}</p>
      </div>

      {loading && (
        <div className="mx-6 mt-4 flex items-center gap-2 rounded-2xl bg-surface p-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Mock data
        </div>
      )}

      <div className="mx-6 mt-4 space-y-3 pb-6">
        {rows.map((wallet) => (
          <div key={wallet.code} className="rounded-3xl bg-gradient-card p-5 shadow-card">
            <div className="flex items-center gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
                <Landmark className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{wallet.code}</p>
                <p className="truncate text-[11px] text-muted-foreground">{wallet.name}</p>
              </div>
              <div className="text-right">
                <p translate="no" className="text-sm font-semibold tabular-nums">
                  {wallet.balance}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {t("p0b.pending")} {wallet.pending}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <Link
                to="/cards"
                className="flex items-center justify-center gap-2 rounded-2xl bg-surface/60 py-3 text-[11px] font-medium transition-all hover:bg-surface active:scale-95"
              >
                <CreditCard className="h-4 w-4 text-primary" />
                {t("p0b.cards.fundFromWallet")}
              </Link>
              <Link
                to="/convert"
                className="flex items-center justify-center gap-2 rounded-2xl bg-surface/60 py-3 text-[11px] font-medium transition-all hover:bg-surface active:scale-95"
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

