import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, ChevronLeft, Copy, Info, Lock } from "lucide-react";
import { useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { useLang } from "@/lib/i18n";
import { formatPercent } from "@/lib/decimal";
import { DEPOSIT_CHAINS, DEPOSIT_RULES, FEES, LIMITS } from "@/config/app.config";

export const Route = createFileRoute("/deposit")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 充值" },
      { name: "description", content: "FastLink Prime 多链永久固定充值地址与充值规则说明。" },
      { property: "og:title", content: "FastLink Prime — 充值" },
      { property: "og:description", content: "TRC20 / ERC20 / BEP20 永久固定充值地址，资金仅入钱包余额。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DepositPage,
});

function DepositPage() {
  const { t } = useLang();
  const [chainIndex, setChainIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const chain = DEPOSIT_CHAINS[chainIndex];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(chain.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <MobileShell>
      <StatusBar title={t("p0b.deposit.title")} />
      <div className="px-6 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0b.deposit.title")}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("p0b.walletOnlyNotice")}</p>
      </div>

      {/* 公链选择 */}
      <div className="mx-6 mt-5">
        <p className="text-xs font-semibold text-muted-foreground">{t("p0b.deposit.chain")}</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {DEPOSIT_CHAINS.map((item, index) => (
            <button
              key={item.chain}
              onClick={() => setChainIndex(index)}
              className={`rounded-2xl px-2 py-3 text-[11px] font-semibold transition-all active:scale-95 ${
                index === chainIndex
                  ? "bg-primary/20 text-primary ring-1 ring-primary/50"
                  : "bg-surface/60 text-muted-foreground hover:bg-surface"
              }`}
            >
              {item.chain}
              <span className="mt-0.5 block text-[9px] font-normal opacity-70">{item.network}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 永久固定地址 */}
      <div className="mx-6 mt-5 rounded-3xl bg-gradient-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-muted-foreground">{t("p0b.deposit.address")}</p>
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
            <Lock className="h-3 w-3" /> {t("p0b.deposit.permanent")}
          </span>
        </div>
        <p
          translate="no"
          className="mt-3 break-all rounded-2xl bg-surface/60 p-4 font-mono text-xs leading-relaxed"
        >
          {chain.address}
        </p>
        <button
          onClick={copy}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-primary py-3 font-display text-sm font-semibold text-primary-foreground shadow-glow transition-transform active:scale-95"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? t("p0b.deposit.copied") : t("p0b.deposit.copy")}
        </button>
        <p className="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
          {t("p0b.deposit.permanentHint")}
        </p>
      </div>

      {/* 费用说明：区分链上网络费与平台服务费 */}
      <div className="mx-6 mt-5 rounded-3xl border border-border/50 bg-surface/50 p-5">
        <p className="font-display text-sm font-semibold">{t("p0b.deposit.fees")}</p>
        <div className="mt-3 space-y-2 text-xs">
          <div className="flex items-start justify-between gap-3">
            <span className="text-muted-foreground">
              {t("p0b.deposit.networkFee")}
              <span className="mt-0.5 block text-[10px] opacity-70">
                {t("p0b.deposit.networkFeeNote")}
              </span>
            </span>
            <span className="shrink-0 font-semibold uppercase">{DEPOSIT_RULES.networkFeePaidBy}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">{t("p0b.deposit.serviceFee")}</span>
            <span translate="no" className="font-semibold tabular-nums">
              {formatPercent(FEES.deposit.onChain.rate)}
            </span>
          </div>
        </div>
      </div>

      {/* 充值规则 */}
      <div className="mx-6 mt-5 mb-6 rounded-3xl border border-accent/30 bg-accent/10 p-5">
        <p className="flex items-center gap-2 font-display text-sm font-semibold">
          <Info className="h-4 w-4 text-accent" /> {t("p0b.deposit.rules")}
        </p>
        <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-muted-foreground">
          <li>· {t("p0b.deposit.rule1", { asset: chain.asset, chain: chain.chain })}</li>
          <li>
            · {t("p0b.deposit.rule2", { min: LIMITS.deposit.minPerTx, asset: chain.asset })}
          </li>
          <li>· {t("p0b.deposit.rule3", { conf: chain.confirmations })}</li>
          <li>· {t("p0b.deposit.rule4")}</li>
          <li>· {t("p0b.deposit.rule5")}</li>
        </ul>
      </div>
    </MobileShell>
  );
}

