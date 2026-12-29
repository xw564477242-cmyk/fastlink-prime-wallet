import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, CreditCard, ShieldAlert, Sparkles } from "lucide-react";
import { useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { ActionModal, type ActionState } from "@/components/ActionModal";
import { KycGate } from "@/components/KycGate";
import { useLang } from "@/lib/i18n";
import { formatAmount } from "@/lib/decimal";
import { cardQuoteData, QuoteError, type CardQuote } from "@/lib/data-source";
import { QuotePanel, useQuoteCountdown } from "@/components/QuotePanel";

import { CARD_PRODUCTS, type CardProductType } from "@/config/app.config";

export const Route = createFileRoute("/cards/apply")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 卡片申请" },
      { name: "description", content: "申请 FastLink Prime 虚拟卡或实体卡，开卡手续费与月服务费一目了然。" },
      { property: "og:title", content: "FastLink Prime — 卡片申请" },
      { property: "og:description", content: "虚拟卡即时开卡，实体卡邮寄开卡，开卡前校验 KYC 等级。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CardApplyPage,
});

const META: Record<CardProductType, { icon: typeof Sparkles; nameKey: string; descKey: string; feature: "cardApplyVirtual" | "cardApplyPhysical" }> = {
  virtual: {
    icon: Sparkles,
    nameKey: "p1.cards.virtual",
    descKey: "p1.cards.virtualDesc",
    feature: "cardApplyVirtual",
  },
  physical: {
    icon: CreditCard,
    nameKey: "p1.cards.physical",
    descKey: "p1.cards.physicalDesc",
    feature: "cardApplyPhysical",
  },
};

function CardApplyPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<CardProductType | null>(null);
  const [alias, setAlias] = useState("");
  const [modalState, setModalState] = useState<ActionState>("review");
  const [quote, setQuote] = useState<CardQuote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const { secondsLeft, expired } = useQuoteCountdown(quote);

  const product = selected ? CARD_PRODUCTS.find((p) => p.type === selected)! : null;

  const requestQuote = async (type: CardProductType) => {
    setQuoting(true);
    setErrorText(null);
    try {
      setQuote(await cardQuoteData.quoteApply({ type }));
    } catch {
      setQuote(null);
    } finally {
      setQuoting(false);
    }
  };

  const confirm = async () => {
    if (!product || !quote || expired || quote.insufficient) return;
    setModalState("pending");
    setErrorText(null);
    try {
      // 幂等键随报价绑定，重复提交不会二次扣款
      const res = await cardQuoteData.submit({
        quoteId: quote.quoteId,
        idempotencyKey: `apply_${quote.quoteId}`,
        alias: alias.trim() || t(META[product.type].nameKey),
      });
      if (res.status === "duplicate") setErrorText(t("w3.quote.duplicate"));
      setModalState("success");
    } catch (e) {
      if (e instanceof QuoteError) {
        setErrorText(`${t(`w3.err.${e.code}`)} · ${t("w3.err.trace", { id: e.traceId })}`);
      }
      setModalState("failed");
    }
  };


  return (
    <MobileShell hideNav>
      <StatusBar title={t("p1.cards.applyTitle")} />
      <div className="px-6 pt-2">
        <Link to="/cards" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p1.cards.applyTitle")}</h1>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          {t("p1.cards.applySubtitle")}
        </p>
      </div>

      <div className="mx-6 mt-5 space-y-4 pb-8">
        {CARD_PRODUCTS.map((item) => {
          const meta = META[item.type];
          const Icon = meta.icon;
          return (
            <KycGate key={item.type} feature={meta.feature}>
              {({ allowed, required, guard }) => (
                <div className="rounded-3xl bg-gradient-card p-5 shadow-card">
                  <div className="flex items-center gap-3">
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary/15 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{t(meta.nameKey)}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{t(meta.descKey)}</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 rounded-2xl bg-surface/60 p-4 text-[11px]">
                    <Row
                      label={t("p1.cards.issueFee")}
                      value={`${formatAmount(item.issueFee)} ${item.currency}`}
                    />
                    <Row
                      label={t("p1.cards.monthlyFee")}
                      value={`${formatAmount(item.monthlyFee)} ${item.currency}/mo`}
                    />
                    <Row
                      label={t("p1.cards.delivery")}
                      value={
                        item.deliveryDays === 0
                          ? t("p1.cards.deliveryInstant")
                          : t("p1.cards.deliveryDays", { days: item.deliveryDays })
                      }
                    />
                    <Row
                      label={t("p1.cards.limit.perTx")}
                      value={`${item.perTxLimit.toLocaleString()} ${item.currency}`}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] ${
                        allowed ? "text-muted-foreground" : "text-accent"
                      }`}
                    >
                      <ShieldAlert className="h-3 w-3" />
                      {t("p1.cards.kycRequired", { level: required })}
                    </span>
                    <button
                      onClick={() =>
                        guard(() => {
                          setSelected(item.type);
                          setAlias("");
                          setQuote(null);
                          setErrorText(null);
                          setModalState("review");
                          void requestQuote(item.type);
                        })
                      }
                      className="rounded-full bg-gradient-primary px-4 py-2 text-[11px] font-semibold text-primary-foreground shadow-glow active:scale-95"
                    >
                      {t("p1.cards.applyNow")}
                    </button>

                  </div>
                </div>
              )}
            </KycGate>
          );
        })}

        <p className="rounded-2xl border border-border/50 bg-surface/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
          {t("p1.cards.topUpRule")}
        </p>
      </div>

      {product && modalState === "review" && (
        <div
          className="fixed inset-0 z-50 mx-auto flex max-w-md items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setSelected(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-border/60 bg-background p-6 pb-8"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-muted" />
            <h3 className="font-display text-lg font-bold">{t("p1.cards.applyConfirm")}</h3>
            <label className="mt-4 block text-[11px] text-muted-foreground">
              {t("p1.cards.alias")}
              <input
                value={alias}
                maxLength={24}
                onChange={(e) => setAlias(e.target.value)}
                placeholder={t("p1.cards.aliasPlaceholder")}
                className="mt-1 w-full rounded-2xl bg-surface/60 px-4 py-3 text-sm text-foreground outline-none"
              />
            </label>
            <div className="mt-4 space-y-2 rounded-2xl border border-border/60 bg-surface/60 p-4 text-xs">
              <Row label={t("p1.cards.type")} value={t(META[product.type].nameKey)} />
            </div>

            <div className="mt-3">
              {quote ? (
                <QuotePanel
                  quote={quote}
                  expired={expired}
                  secondsLeft={secondsLeft}
                  onRefresh={() => void requestQuote(product.type)}
                />
              ) : (
                <button
                  disabled={quoting}
                  onClick={() => void requestQuote(product.type)}
                  className="w-full rounded-2xl border border-border/60 bg-surface/60 py-3 text-xs font-semibold disabled:opacity-50"
                >
                  {quoting ? t("w3.quote.submitting") : t("w3.quote.get")}
                </button>
              )}
            </div>

            {errorText && <p className="mt-2 text-[11px] text-destructive">{errorText}</p>}

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setSelected(null)}
                className="flex-1 rounded-2xl border border-border/60 bg-surface/60 py-3 text-sm font-semibold"
              >
                {t("common.cancel")}
              </button>
              <button
                disabled={!quote || expired || quote.insufficient}
                onClick={() => void confirm()}
                className="flex-1 rounded-2xl bg-gradient-primary py-3 font-display text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-40 disabled:shadow-none"
              >
                {t("p1.cards.applyConfirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionModal
        open={Boolean(product) && modalState !== "review"}
        state={modalState}
        title={modalState === "success" ? t("p1.cards.applySuccess") : t("p1.cards.applyTitle")}
        description={
          modalState === "failed"
            ? (errorText ?? undefined)
            : modalState === "success"
              ? t("p1.cards.applySuccessDesc")
              : undefined
        }
        onClose={() => setSelected(null)}
        onSuccess={() => {
          setSelected(null);
          void navigate({ to: "/cards" });
        }}
        onRetry={() => void confirm()}
      />
    </MobileShell>
  );

}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span translate="no" className="font-semibold tabular-nums">
        {value}
      </span>
    </div>
  );
}

