import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, CreditCard, Loader2, Snowflake, Sparkles, Sun, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { ActionModal, type ActionState } from "@/components/ActionModal";
import { KycGate, KycLockBadge } from "@/components/KycGate";
import { useLang } from "@/lib/i18n";
import { add, formatAmount, gt, gte, lte, maxDec, mul, toDecimal, type Decimal } from "@/lib/decimal";
import { maskCardNumber } from "@/lib/mask";
import { cardIssuingData, cardQuoteData, QuoteError, type CardQuote, type IssuedCard } from "@/lib/data-source";
import { generateIdempotencyKey, useQuoteCountdown } from "@/components/QuotePanel";
import { CARD_FUNDING_RULES } from "@/config/app.config";
import { CardOpsDrawer } from "@/components/CardOpsDrawer";

export const Route = createFileRoute("/cards/$cardId/")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 卡片详情" },
      { name: "description", content: "卡片基础信息、限额配置与钱包余额充值，链上资产禁止直充卡片。" },
      { property: "og:title", content: "FastLink Prime — 卡片详情" },
      { property: "og:description", content: "卡片充值仅允许平台钱包余额转入。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CardDetailPage,
});

function CardDetailPage() {
  const { t, lang } = useLang();
  const { cardId } = Route.useParams();
  const navigate = useNavigate();
  const [card, setCard] = useState<IssuedCard | null>(null);
  const [loading, setLoading] = useState(true);
  const [available, setAvailable] = useState<Decimal>("0");
  const [amount, setAmount] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalState, setModalState] = useState<ActionState>("review");
  const [quote, setQuote] = useState<CardQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [idemKey, setIdemKey] = useState("");

  const reload = async () => {
    const [row, balance] = await Promise.all([
      cardIssuingData.getCard(cardId),
      cardIssuingData.getWalletAvailable(),
    ]);
    setCard(row);
    setAvailable(balance);
    setLoading(false);
  };

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cardId]);

  const numeric = toDecimal(amount);
  const estFee = maxDec(mul(numeric, CARD_FUNDING_RULES.feeRate), CARD_FUNDING_RULES.minFee);
  const estTotal = add(numeric, estFee);
  const { secondsLeft, expired } = useQuoteCountdown(quote);

  const toggleFrozen = async () => {
    if (!card || card.status === "lost") return;
    const next = await cardIssuingData.setStatus(
      card.id,
      card.status === "frozen" ? "active" : "frozen",
    );
    if (next) setCard(next);
  };

  /** W3：确认前必须先取得后端报价，前端不再自算最终扣款 */
  const requestQuote = async () => {
    if (!card) return null;
    try {
      const q = await cardQuoteData.quoteTopUp({
        cardId: card.id,
        amount: numeric,
        source: "wallet_balance",
      });
      setQuote(q);
      setQuoteError(null);
      return q;
    } catch (e) {
      setQuote(null);
      if (e instanceof QuoteError) setQuoteError(t(`w3.err.${e.code}`));
      return null;
    }
  };

  const openReview = async () => {
    setFormError(null);
    if (
      amount.trim() === "" ||
      !gte(numeric, CARD_FUNDING_RULES.minTopUp) ||
      !lte(numeric, CARD_FUNDING_RULES.maxTopUp)
    ) {
      setFormError(t("p1.cards.topUpInvalid"));
      return;
    }
    if (gt(estTotal, available)) {
      setFormError(t("p1.cards.topUpInsufficient"));
      return;
    }
    const q = await requestQuote();
    if (!q) {
      setFormError(quoteError ?? t("p1.cards.topUpInvalid"));
      return;
    }
    if (q.insufficient) {
      setFormError(t("w3.quote.insufficient"));
      return;
    }
    setIdemKey(generateIdempotencyKey());
    setModalState("review");
    setModalOpen(true);
  };

  const confirm = async () => {
    if (!card || !quote) return;
    setModalState("pending");
    try {
      if (Date.parse(quote.expiresAt) <= Date.now()) throw new QuoteError("QUOTE_EXPIRED");
      // 原子扣费：钱包扣款与卡片入账一次完成，幂等键防重复扣款
      const res = await cardQuoteData.submit({
        quoteId: quote.quoteId,
        idempotencyKey: idemKey,
      });
      if (res.status === "duplicate") setQuoteError(t("w3.quote.duplicate"));
      await reload();
      setAmount("");
      setQuote(null);
      setModalState("success");
    } catch (e) {
      if (e instanceof QuoteError) {
        setQuoteError(`${t(`w3.err.${e.code}`)} · ${t("w3.err.trace", { id: e.traceId })}`);
      }
      setModalState("failed");
    }
  };


  if (loading) {
    return (
      <MobileShell>
        <StatusBar title={t("p1.cards.detail")} />
        <div className="grid h-[60vh] place-items-center text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </MobileShell>
    );
  }

  if (!card) {
    return (
      <MobileShell>
        <StatusBar title={t("p1.cards.detail")} />
        <div className="px-6 pt-6 text-center text-sm text-muted-foreground">
          {t("p1.cards.notFound")}
        </div>
      </MobileShell>
    );
  }

  const Icon = card.type === "virtual" ? Sparkles : CreditCard;
  const frozen = card.status !== "active";

  return (
    <MobileShell>
      <StatusBar title={t("p1.cards.detail")} />
      <div className="px-6 pt-2">
        <Link to="/cards" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
      </div>

      {/* 卡片基础信息 */}
      <div className="mx-6 mt-4 rounded-3xl bg-gradient-card p-5 shadow-card">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-primary/15 text-primary">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{card.alias}</p>
            <p translate="no" className="mt-1 font-mono text-[11px] text-muted-foreground">
              {maskCardNumber(card.last4)}
            </p>
          </div>
          <button
            disabled={card.status === "lost"}
            onClick={() => void toggleFrozen()}
            className="inline-flex items-center gap-1 rounded-full border border-border/60 bg-surface/60 px-3 py-1.5 text-[11px] font-semibold disabled:opacity-40"
          >
            {card.status === "frozen" ? (
              <>
                <Sun className="h-3.5 w-3.5" /> {t("p1.cards.unfreeze")}
              </>
            ) : (
              <>
                <Snowflake className="h-3.5 w-3.5" /> {t("p1.cards.freeze")}
              </>
            )}
          </button>
        </div>

        <div className="mt-5">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
            {t("p1.cards.balance")}
          </p>
          <p translate="no" className="mt-1 font-display text-3xl font-bold tabular-nums">
            {formatAmount(card.balance)}{" "}
            <span className="text-sm font-semibold text-muted-foreground">{card.currency}</span>
          </p>
        </div>

        <div className="mt-4 space-y-2 rounded-2xl bg-surface/60 p-4 text-[11px]">
          <Row
            label={t("p1.cards.type")}
            value={card.type === "virtual" ? t("p1.cards.virtual") : t("p1.cards.physical")}
          />
          <Row label={t("p1.cards.expiry")} value={card.expiry} />
          <Row label={t("p1.cards.statusLabel")} value={t(`p1.cards.status.${card.status}`)} />
          <Row
            label={t("p1.cards.issuedAt")}
            value={new Date(card.issuedAt).toLocaleDateString(lang)}
          />
        </div>
      </div>

      {/* 限额配置 */}
      <div className="mx-6 mt-4 rounded-3xl border border-border/50 bg-surface/50 p-5">
        <p className="font-display text-sm font-semibold">{t("p1.cards.limits")}</p>
        <div className="mt-3 space-y-2 text-[11px]">
          <Row
            label={t("p1.cards.limit.perTx")}
            value={`${formatAmount(card.limits.perTx, 0)} ${card.currency}`}
          />
          <Row
            label={t("p1.cards.limit.daily")}
            value={`${formatAmount(card.limits.daily, 0)} ${card.currency}`}
          />
          <Row
            label={t("p1.cards.limit.monthly")}
            value={`${formatAmount(card.limits.monthly, 0)} ${card.currency}`}
          />
        </div>
      </div>

      {/* 卡片充值：资金来源仅限平台钱包余额 */}
      <div className="mx-6 mt-4 rounded-3xl bg-gradient-card p-5 shadow-card">
        <p className="font-display text-sm font-semibold">{t("p1.cards.topUp")}</p>

        <div className="mt-3 flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4">
          <Wallet className="h-4 w-4 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold">{t("p1.cards.walletBalance")}</p>
            <p translate="no" className="mt-0.5 text-[10px] text-muted-foreground">
              {t("p1.cards.topUpAvailable", {
                amount: available.toLocaleString(),
                currency: CARD_FUNDING_RULES.settlementCurrency,
              })}
            </p>
          </div>
          <span className="rounded-full bg-primary/20 px-2 py-0.5 text-[9px] font-semibold text-primary">
            {t("p1.cards.topUpSource")}
          </span>
        </div>

        <p className="mt-3 rounded-2xl border border-border/50 bg-surface/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
          {t("p1.cards.topUpRule")}
        </p>

        {/* 冻结/挂失状态：充值入口整体禁用并给出提示 */}
        {frozen && (
          <div className="mt-3 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent/10 p-4">
            <Snowflake className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-accent">
                {card.status === "lost"
                  ? t("p1.cards.lostTopUpTitle")
                  : t("p1.cards.frozenTopUpTitle")}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                {card.status === "lost"
                  ? t("p1.cards.lostTopUpDesc")
                  : t("p1.cards.frozenTopUpDesc")}
              </p>
            </div>
          </div>
        )}

        <div
          className={`mt-4 flex items-center gap-2 rounded-2xl bg-surface/60 px-4 py-3 ${
            frozen ? "opacity-50" : ""
          }`}
        >
          <input
            inputMode="decimal"
            value={amount}
            maxLength={12}
            disabled={frozen}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
            placeholder="0.00"
            className="w-full bg-transparent text-lg font-semibold outline-none disabled:cursor-not-allowed"
          />
          <span className="text-xs text-muted-foreground">
            {CARD_FUNDING_RULES.settlementCurrency}
          </span>
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          {t("p1.cards.topUpLimits", {
            min: CARD_FUNDING_RULES.minTopUp,
            max: CARD_FUNDING_RULES.maxTopUp.toLocaleString(),
            daily: CARD_FUNDING_RULES.dailyMax.toLocaleString(),
          })}
        </p>
        {formError && <p className="mt-2 text-[11px] text-destructive">{formError}</p>}

        <KycGate feature="cardTopUp">
          {({ allowed, required, guard }) => (
            <>
              {!allowed && !frozen && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-accent/30 bg-accent/10 p-3 text-[11px] text-accent">
                  <span>{t("p1.gate.blockedHint")}</span>
                  <KycLockBadge required={required} />
                </div>
              )}
              <button
                disabled={frozen}
                onClick={() => guard(() => void openReview())}
                className="mt-4 w-full rounded-2xl bg-gradient-primary py-3 font-display text-sm font-semibold text-primary-foreground shadow-glow active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
              >
                {frozen ? t("p1.cards.topUpDisabled") : t("p1.cards.topUpConfirm")}
              </button>
            </>
          )}
        </KycGate>

      </div>

      {/* 附属查询：申请进度 / 费用明细 / 冻结记录，页面内 Drawer 唤起 */}
      <CardOpsDrawer cardId={card.id} />

      {/* 卡片消费记录入口 */}
      <div className="mx-6 mt-4 mb-8">
        <Link
          to="/cards/$cardId/transactions"
          params={{ cardId: card.id }}
          className="flex items-center gap-3 rounded-3xl border border-border/50 bg-surface/50 p-5"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t("p1.cards.viewTxns")}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {t("p1.cards.txnsSubtitle")}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
        </Link>
      </div>

      <ActionModal
        open={modalOpen}
        state={modalState}
        title={modalState === "success" ? t("p1.cards.topUpSuccess") : t("p1.cards.topUp")}
        description={
          modalState === "failed"
            ? (quoteError ?? t("p1.cards.topUpRule"))
            : modalState === "success"
              ? t("p1.cards.topUpSuccessDesc")
              : t("p1.cards.topUpRule")
        }
        rows={
          modalState === "review"
            ? [
                { label: t("p1.cards.topUpSource"), value: t("p1.cards.walletBalance") },
                {
                  label: t("p1.cards.topUpAmount"),
                  value: `${formatAmount(numeric)} ${CARD_FUNDING_RULES.settlementCurrency}`,
                },
                {
                  label: t("p1.cards.topUpFee"),
                  value: `${formatAmount(quote?.feeTotal ?? estFee)} ${CARD_FUNDING_RULES.settlementCurrency}`,
                },
                {
                  label: t("p1.cards.topUpTotal"),
                  value: `${formatAmount(quote?.totalDebit ?? estTotal)} ${CARD_FUNDING_RULES.settlementCurrency}`,
                },
                {
                  label: t("w3.quote.cardCredit"),
                  value: `${formatAmount(quote?.cardCredit ?? numeric)} ${CARD_FUNDING_RULES.settlementCurrency}`,
                },
                {
                  label: t("w3.quote.configVersion"),
                  value: quote?.productConfigVersion ?? "-",
                },
                {
                  label: t("w3.quote.title"),
                  value: expired
                    ? t("w3.quote.expired")
                    : t("w3.quote.validFor", { sec: secondsLeft }),
                },
              ]
            : undefined
        }
        confirmLabel={t("p1.cards.topUpConfirm")}
        onConfirm={() => void confirm()}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          setModalOpen(false);
          void navigate({ to: "/cards/$cardId/transactions", params: { cardId: card.id } });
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

