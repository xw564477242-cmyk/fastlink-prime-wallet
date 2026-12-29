import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ChevronLeft, Info, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { ActionModal, type ActionState } from "@/components/ActionModal";
import { KycGate } from "@/components/KycGate";
import { useLang } from "@/lib/i18n";
import { formatAmount, formatPercent, formatRate, gt, isZero, lt, minDec, toDecimal, type Decimal } from "@/lib/decimal";
import { CONVERT_CONFIG, FIAT_CURRENCIES, KYC_REQUIREMENTS } from "@/config/app.config";
import { assetData, convertData, type ConvertQuote } from "@/lib/data-source";

export const Route = createFileRoute("/convert")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 兑换" },
      { name: "description", content: "数字资产兑换法币，带报价有效期与风控拦截。" },
      { property: "og:title", content: "FastLink Prime — 兑换" },
      { property: "og:description", content: "数字资产兑换法币，报价倒计时与限额拦截。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConvertPage,
});

const SOURCES = ["USDT", "USDC"] as const;

function ConvertPage() {
  const { t } = useLang();
  const [from, setFrom] = useState<string>(SOURCES[0]);
  const [to, setTo] = useState<string>(FIAT_CURRENCIES[0].code);
  const [amount, setAmount] = useState("");
  const [available, setAvailable] = useState<Decimal>("0");
  const [quote, setQuote] = useState<ConvertQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [left, setLeft] = useState(0);
  const [modal, setModal] = useState<ActionState | null>(null);

  useEffect(() => {
    let cancelled = false;
    void assetData.getAvailable(from).then((v) => {
      if (!cancelled) setAvailable(v);
    });
    setQuote(null);
    return () => {
      cancelled = true;
    };
  }, [from]);

  useEffect(() => {
    if (!quote) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((quote.expiresAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [quote]);

  const value = toDecimal(amount || "0");
  const insufficient = gt(value, available);
  const invalid =
    isZero(value) || lt(value, CONVERT_CONFIG.minPerTx) || gt(value, CONVERT_CONFIG.maxPerTx);
  const expired = !!quote && left <= 0;

  const errorText = useMemo(() => {
    if (!amount) return null;
    if (insufficient) return t("p0c.convert.insufficient");
    if (invalid) return t("p0c.convert.invalidAmount");
    return null;
  }, [amount, insufficient, invalid, t]);

  const requestQuote = async () => {
    setQuoting(true);
    const q = await convertData.getQuote({
      from,
      to,
      amount: value,
      spreadRate: CONVERT_CONFIG.spreadRate,
      ttlSec: CONVERT_CONFIG.quoteTtlSec,
    });
    setQuote(q);
    setQuoting(false);
  };

  return (
    <MobileShell>
      <StatusBar title={t("p0c.convert.title")} />
      <div className="px-6 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0c.convert.title")}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("p0c.convert.subtitle")}</p>
      </div>

      <KycGate feature="convert">
        {({ allowed, guard }) => (
          <>
            {!allowed && (
              <div className="mx-6 mt-4 rounded-2xl border border-accent/30 bg-accent/10 p-4 text-[11px] text-accent">
                {t("p0c.convert.kycBlocked", { required: KYC_REQUIREMENTS.convert })}
              </div>
            )}

            <div className="mx-6 mt-5 rounded-3xl bg-gradient-card p-5 shadow-card">
              <p className="text-xs font-semibold text-muted-foreground">{t("p0c.convert.from")}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {SOURCES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setFrom(s)}
                    className={`rounded-2xl py-2.5 text-xs font-semibold transition-all active:scale-95 ${
                      s === from
                        ? "bg-primary/20 text-primary ring-1 ring-primary/50"
                        : "bg-surface/60 text-muted-foreground"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs font-semibold text-muted-foreground">
                  {t("p0c.convert.amount")}
                </p>
                <button
                  onClick={() => {
                    setAmount(minDec(available, CONVERT_CONFIG.maxPerTx));
                    setQuote(null);
                  }}
                  className="text-[11px] font-semibold text-primary"
                >
                  {t("p0c.convert.max")}
                </button>
              </div>
              <input
                inputMode="decimal"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value.replace(/[^\d.]/g, ""));
                  setQuote(null);
                }}
                placeholder="0.00"
                className="mt-2 w-full rounded-2xl bg-surface/60 px-4 py-3 text-lg font-semibold tabular-nums outline-none"
              />
              <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                <span translate="no">
                  {t("p0c.convert.available", { amount: formatAmount(available), symbol: from })}
                </span>
                <span translate="no">
                  {t("p0c.convert.limits", {
                    min: CONVERT_CONFIG.minPerTx,
                    max: CONVERT_CONFIG.maxPerTx,
                  })}
                </span>
              </div>

              <div className="my-4 flex justify-center">
                <div className="grid h-8 w-8 place-items-center rounded-full bg-surface/60">
                  <ArrowDown className="h-4 w-4 text-primary" />
                </div>
              </div>

              <p className="text-xs font-semibold text-muted-foreground">{t("p0c.convert.to")}</p>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {FIAT_CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    onClick={() => {
                      setTo(c.code);
                      setQuote(null);
                    }}
                    className={`rounded-2xl py-2.5 text-[11px] font-semibold transition-all active:scale-95 ${
                      c.code === to
                        ? "bg-primary/20 text-primary ring-1 ring-primary/50"
                        : "bg-surface/60 text-muted-foreground"
                    }`}
                  >
                    {c.code}
                  </button>
                ))}
              </div>
            </div>

            {errorText && (
              <p className="mx-6 mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-[11px] text-destructive">
                {errorText}
              </p>
            )}

            <div className="mx-6 mt-4">
              <button
                disabled={!!errorText || !value || quoting}
                onClick={() => guard(() => void requestQuote())}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-border/60 bg-surface/60 py-3 text-sm font-semibold disabled:opacity-50"
              >
                {quoting && <Loader2 className="h-4 w-4 animate-spin" />}
                {quote ? t("p0c.convert.refreshQuote") : t("p0c.convert.getQuote")}
              </button>
            </div>

            {quote && (
              <div
                className={`mx-6 mt-4 rounded-3xl border p-5 ${
                  expired ? "border-destructive/50 bg-destructive/5" : "border-border/50 bg-surface/50"
                }`}
              >
                <div className="space-y-2 text-xs">
                  <Row label={t("p0c.convert.rate")} value={`1 ${quote.from} = ${formatRate(quote.effectiveRate)} ${quote.to}`} />
                  <Row
                    label={t("p0c.convert.spread")}
                    value={`${formatPercent(quote.spreadRate)}`}
                  />
                  <Row
                    label={t("p0c.convert.receive")}
                    value={`${formatAmount(quote.receive)} ${quote.to}`}
                  />
                </div>
                <p
                  className={`mt-3 text-[11px] ${expired ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {expired
                    ? t("p0c.convert.expired")
                    : t("p0c.convert.validFor", { sec: left })}
                </p>
              </div>
            )}

            <div className="mx-6 mt-5 mb-8">
              <button
                disabled={!quote || expired || !!errorText}
                onClick={() => guard(() => setModal("review"))}
                className="w-full rounded-2xl bg-gradient-primary py-3.5 font-display text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-50"
              >
                {!quote
                  ? t("p0b.withdraw.submitNeedQuote")
                  : expired
                    ? t("p0c.convert.expired")
                    : t("p0c.convert.submit")}
              </button>
              <p className="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 h-3 w-3 shrink-0 text-accent" />
                {t("p0b.walletOnlyNotice")}
              </p>
            </div>

            <ActionModal
              open={modal !== null}
              state={modal ?? "review"}
              onClose={() => setModal(null)}
              title={
                modal === "success"
                  ? t("p0c.convert.successTitle")
                  : t("p0c.convert.confirmTitle")
              }
              description={modal === "success" ? t("p0c.convert.successDesc") : undefined}
              rows={
                quote
                  ? [
                      { label: t("p0c.convert.amount"), value: `${quote.amount} ${quote.from}` },
                      {
                        label: t("p0c.convert.rate"),
                        value: formatRate(quote.effectiveRate),
                      },
                      {
                        label: t("p0c.convert.receive"),
                        value: `${formatAmount(quote.receive)} ${quote.to}`,
                      },
                    ]
                  : []
              }
              onConfirm={() => {
                setModal("pending");
                setTimeout(() => setModal("success"), 900);
              }}
              onSuccess={() => {
                setModal(null);
                setQuote(null);
                setAmount("");
              }}
            />
          </>
        )}
      </KycGate>
    </MobileShell>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span translate="no" className="font-semibold tabular-nums">
        {value}
      </span>
    </div>
  );
}

