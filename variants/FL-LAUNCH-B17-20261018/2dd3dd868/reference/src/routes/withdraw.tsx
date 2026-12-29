import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Clock, Plus, ShieldCheck, Trash2, Pencil } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { ActionModal, type ActionState } from "@/components/ActionModal";
import { KycGate, KycLockBadge } from "@/components/KycGate";

import { useLang } from "@/lib/i18n";
import { formatAmount, formatMoney, gte, lte, minDec, toDecimal, type Decimal } from "@/lib/decimal";
import { assetData, withdrawData, type WithdrawAddress, type WithdrawQuote } from "@/lib/data-source";
import { DEPOSIT_CHAINS, FEES, LIMITS, WITHDRAW_CONFIG } from "@/config/app.config";

export const Route = createFileRoute("/withdraw")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 提现" },
      { name: "description", content: "FastLink Prime 提现：地址簿按公链过滤、OTP 校验、费用明细与报价有效期。" },
      { property: "og:title", content: "FastLink Prime — 提现" },
      { property: "og:description", content: "提币地址严格绑定公链，提交前展示完整费用明细。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WithdrawPage,
});

const CHAINS = DEPOSIT_CHAINS.map((c) => ({ chain: c.chain, network: c.network, asset: c.asset }));
const NETWORK_FEES: Record<string, Decimal> = FEES.withdraw.onChain.networkFee;

function formatDuration(sec: number) {
  if (sec >= 3600) return `${Math.round(sec / 3600)}h`;
  if (sec >= 60) return `${Math.round(sec / 60)}m`;
  return `${sec}s`;
}

type OtpIntent =
  | { kind: "add" }
  | { kind: "edit"; row: WithdrawAddress }
  | { kind: "delete"; row: WithdrawAddress };

function WithdrawPage() {
  const { t } = useLang();
  const [chainIndex, setChainIndex] = useState(0);
  const chain = CHAINS[chainIndex];

  const [addresses, setAddresses] = useState<WithdrawAddress[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [available, setAvailable] = useState<Decimal>("0");
  const [amount, setAmount] = useState("");
  const [quote, setQuote] = useState<WithdrawQuote | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);

  // 地址簿表单 + OTP
  const [intent, setIntent] = useState<OtpIntent | null>(null);
  const [formLabel, setFormLabel] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);

  // 提现确认弹窗
  const [modalOpen, setModalOpen] = useState(false);
  const [modalState, setModalState] = useState<ActionState>("review");

  const reload = useCallback(async () => {
    const rows = await withdrawData.listAddresses(chain.chain);
    setAddresses(rows);
    setSelectedId((prev) => (rows.some((r) => r.id === prev) ? prev : (rows[0]?.id ?? null)));
  }, [chain.chain]);

  useEffect(() => {
    void reload();
    void assetData.getAvailable(chain.asset).then(setAvailable);
    setQuote(null);
  }, [reload, chain.asset]);

  // 报价倒计时，过期锁定提交
  useEffect(() => {
    if (!quote) return;
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((quote.expiresAt - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [quote]);

  const decimalAmount = toDecimal(amount);
  const amountValid =
    amount.trim() !== "" &&
    gte(decimalAmount, LIMITS.withdraw.minPerTx) &&
    lte(decimalAmount, minDec(LIMITS.withdraw.maxPerTx, available));

  const selected = useMemo(
    () => addresses.find((a) => a.id === selectedId) ?? null,
    [addresses, selectedId],
  );
  const selectedCooling = Boolean(selected?.cooldownUntil && selected.cooldownUntil > Date.now());

  const requestQuote = async () => {
    setFormError(null);
    if (!selected) return setFormError(t("p0b.withdraw.selectAddress"));
    if (!amountValid) return setFormError(t("p0b.withdraw.amountInvalid"));
    const next = await withdrawData.getQuote({
      amount: decimalAmount,
      networkFee: NETWORK_FEES[chain.chain] ?? "0",
      rate: FEES.withdraw.onChain.rate,
      minFee: FEES.withdraw.onChain.minFee,
      ttlSec: WITHDRAW_CONFIG.quoteTtlSec,
    });
    setQuote(next);
  };

  const quoteExpired = Boolean(quote) && secondsLeft <= 0;
  const canSubmit = Boolean(quote) && !quoteExpired && !selectedCooling;

  const submit = () => {
    setModalState("review");
    setModalOpen(true);
  };

  const confirm = () => {
    setModalState("pending");
    setTimeout(() => setModalState("success"), 1200);
  };

  const submitOtp = async () => {
    if (otp.length !== WITHDRAW_CONFIG.addressBook.otpLength || !/^\d+$/.test(otp)) {
      setOtpError(t("p0b.withdraw.otpInvalid"));
      return;
    }
    if (!intent) return;
    const cooldownSec = WITHDRAW_CONFIG.addressBook.newAddressCooldownSec;
    if (intent.kind === "add") {
      await withdrawData.addAddress({
        label: formLabel || chain.chain,
        chain: chain.chain,
        address: formAddress,
        cooldownSec,
      });
    } else if (intent.kind === "edit") {
      await withdrawData.updateAddress(intent.row.id, {
        label: formLabel || intent.row.label,
        cooldownSec: WITHDRAW_CONFIG.addressBook.editCooldownSec,
      });
    } else {
      await withdrawData.deleteAddress(intent.row.id);
    }
    setIntent(null);
    setOtp("");
    setOtpError(null);
    setFormLabel("");
    setFormAddress("");
    await reload();
  };

  return (
    <MobileShell>
      <StatusBar title={t("p0b.withdraw.title")} />
      <div className="px-6 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0b.withdraw.title")}</h1>
      </div>

      {/* 公链选择：切换后地址簿自动过滤 */}
      <div className="mx-6 mt-5">
        <p className="text-xs font-semibold text-muted-foreground">{t("p0b.withdraw.network")}</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {CHAINS.map((item, index) => (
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

      {/* 地址簿 */}
      <div className="mx-6 mt-5 rounded-3xl bg-gradient-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-semibold">{t("p0b.withdraw.addressBook")}</p>
          <button
            onClick={() => {
              setIntent({ kind: "add" });
              setFormLabel("");
              setFormAddress("");
              setOtp("");
              setOtpError(null);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-3 py-1 text-[11px] font-semibold text-primary"
          >
            <Plus className="h-3 w-3" /> {t("p0b.withdraw.add")}
          </button>
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground">{t("p0b.withdraw.addressBookHint")}</p>

        <div className="mt-3 space-y-2">
          {addresses.length === 0 && (
            <p className="rounded-2xl bg-surface/60 p-4 text-[11px] text-muted-foreground">
              {t("p0b.withdraw.noAddress")}
            </p>
          )}
          {addresses.map((row) => {
            const cooling = Boolean(row.cooldownUntil && row.cooldownUntil > Date.now());
            return (
              <div
                key={row.id}
                className={`rounded-2xl p-4 transition-all ${
                  selectedId === row.id ? "bg-primary/10 ring-1 ring-primary/40" : "bg-surface/60"
                }`}
              >
                <button onClick={() => setSelectedId(row.id)} className="w-full text-left">
                  <p className="text-xs font-semibold">{row.label}</p>
                  <p translate="no" className="mt-1 break-all font-mono text-[10px] text-muted-foreground">
                    {row.address}
                  </p>
                </button>
                <div className="mt-3 flex items-center justify-between">
                  {cooling ? (
                    <span className="inline-flex items-center gap-1 text-[10px] text-accent">
                      <Clock className="h-3 w-3" />
                      {t("p0b.withdraw.cooling", {
                        time: formatDuration(WITHDRAW_CONFIG.addressBook.newAddressCooldownSec),
                      })}
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground">{row.chain}</span>
                  )}
                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setIntent({ kind: "edit", row });
                        setFormLabel(row.label);
                        setFormAddress(row.address);
                        setOtp("");
                        setOtpError(null);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] text-muted-foreground"
                    >
                      <Pencil className="h-3 w-3" /> {t("p0b.withdraw.edit")}
                    </button>
                    <button
                      onClick={() => {
                        setIntent({ kind: "delete", row });
                        setOtp("");
                        setOtpError(null);
                      }}
                      className="inline-flex items-center gap-1 text-[10px] text-destructive"
                    >
                      <Trash2 className="h-3 w-3" /> {t("p0b.withdraw.delete")}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-3 text-[10px] text-muted-foreground">
          {t("p0b.withdraw.cooldownNotice", {
            time: formatDuration(WITHDRAW_CONFIG.addressBook.newAddressCooldownSec),
          })}
        </p>
      </div>

      {/* 金额 */}
      <div className="mx-6 mt-5 rounded-3xl bg-gradient-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-muted-foreground">{t("p0b.withdraw.amount")}</p>
          <span translate="no" className="text-[10px] text-muted-foreground">
            {t("p0b.available")} {formatAmount(available)} {chain.asset}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-2xl bg-surface/60 px-4 py-3">
          <input
            inputMode="decimal"
            value={amount}
            maxLength={16}
            onChange={(e) => {
              setAmount(e.target.value.replace(/[^0-9.]/g, ""));
              setQuote(null);
            }}
            placeholder="0.00"
            className="w-full bg-transparent text-lg font-semibold outline-none"
          />
          <span className="text-xs text-muted-foreground">{chain.asset}</span>
          <button
            onClick={() => {
              setAmount(minDec(available, LIMITS.withdraw.maxPerTx));
              setQuote(null);
            }}
            className="rounded-full bg-primary/15 px-3 py-1 text-[10px] font-semibold text-primary"
          >
            {t("p0b.withdraw.max")}
          </button>
        </div>
        <p className="mt-2 text-[10px] text-muted-foreground">
          {t("p0b.withdraw.limits", {
            min: LIMITS.withdraw.minPerTx,
            max: LIMITS.withdraw.maxPerTx,
          })}
        </p>
        {formError && <p className="mt-2 text-[11px] text-destructive">{formError}</p>}
        <button
          onClick={() => void requestQuote()}
          className="mt-4 w-full rounded-2xl border border-border/60 bg-surface/60 py-3 text-sm font-semibold transition-all hover:bg-surface active:scale-95"
        >
          {quote ? t("p0b.withdraw.requote") : t("p0b.withdraw.feeBreakdown")}
        </button>
      </div>

      {/* 费用明细 + 报价有效期 */}
      {quote && (
        <div
          className={`mx-6 mt-5 rounded-3xl border bg-surface/50 p-5 ${
            quoteExpired ? "border-destructive/40" : "border-border/50"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-semibold">{t("p0b.withdraw.feeBreakdown")}</p>
            <span
              className={`text-[10px] font-semibold ${quoteExpired ? "text-destructive" : "text-primary"}`}
            >
              {quoteExpired
                ? t("p0b.withdraw.quoteExpired")
                : t("p0b.withdraw.quoteValid", { sec: secondsLeft })}
            </span>
          </div>
          {quoteExpired && (
            <p className="mt-2 flex items-center gap-1 text-[11px] text-destructive">
              <Clock className="h-3 w-3" />
              {t("p0b.withdraw.quoteExpiredHint")}
            </p>
          )}
          <div className="mt-3 space-y-2 text-xs">
            <Row label={t("p0b.withdraw.amount")} value={formatMoney(quote.amount, chain.asset)} />
            <Row
              label={t("p0b.withdraw.networkFee")}
              value={formatMoney(quote.networkFee, chain.asset)}
            />
            <Row
              label={t("p0b.withdraw.serviceFee")}
              value={formatMoney(quote.serviceFee, chain.asset)}
            />
            <div className="border-t border-border/40 pt-2">
              <Row
                label={t("p0b.withdraw.receive")}
                value={formatMoney(quote.receive, chain.asset)}
              />
            </div>
          </div>
          <p className="mt-3 text-[10px] text-muted-foreground">
            {t("p0b.withdraw.review", { time: formatDuration(WITHDRAW_CONFIG.reviewSec) })}
          </p>
        </div>
      )}

      <div className="mx-6 mt-5 mb-6">
        <KycGate feature="withdraw">
          {({ allowed, required, guard }) => (
            <>
              {!allowed && (
                <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-accent/30 bg-accent/10 p-3 text-[11px] text-accent">
                  <span>{t("p1.gate.blockedHint")}</span>
                  <KycLockBadge required={required} />
                </div>
              )}
              <button
                disabled={!canSubmit}
                onClick={() => guard(submit)}
                className="w-full rounded-2xl bg-gradient-primary py-3 font-display text-sm font-semibold text-primary-foreground shadow-glow transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
              >
                {quoteExpired
                  ? t("p0b.withdraw.submitExpired")
                  : !quote
                    ? t("p0b.withdraw.submitNeedQuote")
                    : t("p0b.withdraw.submit")}
              </button>
            </>
          )}
        </KycGate>
      </div>


      {/* 地址簿 OTP 安全校验 */}
      {intent && (
        <div
          className="fixed inset-0 z-50 mx-auto flex max-w-md items-end bg-black/60 backdrop-blur-sm"
          onClick={() => setIntent(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-3xl border-t border-border/60 bg-background p-6 pb-8"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-muted" />
            <h3 className="font-display text-lg font-bold">
              {intent.kind === "add"
                ? t("p0b.withdraw.add")
                : intent.kind === "edit"
                  ? t("p0b.withdraw.edit")
                  : t("p0b.withdraw.delete")}
            </h3>

            {intent.kind !== "delete" && (
              <div className="mt-4 space-y-3">
                <label className="block text-[11px] text-muted-foreground">
                  {t("p0b.withdraw.label")}
                  <input
                    value={formLabel}
                    maxLength={40}
                    onChange={(e) => setFormLabel(e.target.value)}
                    className="mt-1 w-full rounded-2xl bg-surface/60 px-4 py-3 text-sm text-foreground outline-none"
                  />
                </label>
                <label className="block text-[11px] text-muted-foreground">
                  {t("p0b.withdraw.addressValue")} · {chain.chain}
                  <input
                    value={formAddress}
                    maxLength={120}
                    disabled={intent.kind === "edit"}
                    onChange={(e) => setFormAddress(e.target.value.trim())}
                    className="mt-1 w-full rounded-2xl bg-surface/60 px-4 py-3 font-mono text-xs text-foreground outline-none disabled:opacity-60"
                  />
                </label>
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-accent/30 bg-accent/10 p-4">
              <p className="flex items-center gap-2 text-xs font-semibold">
                <ShieldCheck className="h-4 w-4 text-accent" /> {t("p0b.withdraw.otpTitle")}
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">
                {t("p0b.withdraw.otpDesc", {
                  len: WITHDRAW_CONFIG.addressBook.otpLength,
                  time: formatDuration(WITHDRAW_CONFIG.addressBook.otpValiditySec),
                })}
              </p>
              <input
                inputMode="numeric"
                value={otp}
                maxLength={WITHDRAW_CONFIG.addressBook.otpLength}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, ""));
                  setOtpError(null);
                }}
                placeholder={t("p0b.withdraw.otpPlaceholder")}
                className="mt-3 w-full rounded-2xl bg-background/60 px-4 py-3 text-center text-lg font-semibold tracking-[0.4em] outline-none"
              />
              {otpError && <p className="mt-2 text-[11px] text-destructive">{otpError}</p>}
            </div>

            <div className="mt-5 flex gap-2">
              <button
                onClick={() => setIntent(null)}
                className="flex-1 rounded-2xl border border-border/60 bg-surface/60 py-3 text-sm font-semibold"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={() => void submitOtp()}
                className="flex-1 rounded-2xl bg-gradient-primary py-3 font-display text-sm font-semibold text-primary-foreground shadow-glow"
              >
                {t("p0b.withdraw.verify")}
              </button>
            </div>
          </div>
        </div>
      )}

      <ActionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        state={modalState}
        title={
          modalState === "success" ? t("p0b.withdraw.successTitle") : t("p0b.withdraw.confirmTitle")
        }
        description={modalState === "success" ? t("p0b.withdraw.successDesc") : undefined}
        rows={
          quote
            ? [
                { label: t("p0b.withdraw.network"), value: chain.chain },
                { label: t("p0b.withdraw.addressValue"), value: selected?.label ?? "—" },
                {
                  label: t("p0b.withdraw.amount"),
                  value: formatMoney(quote.amount, chain.asset),
                },
                {
                  label: t("p0b.withdraw.networkFee"),
                  value: formatMoney(quote.networkFee, chain.asset),
                },
                {
                  label: t("p0b.withdraw.serviceFee"),
                  value: formatMoney(quote.serviceFee, chain.asset),
                },
                {
                  label: t("p0b.withdraw.receive"),
                  value: formatMoney(quote.receive, chain.asset),
                },
              ]
            : []
        }
        onConfirm={confirm}
        onSuccess={() => {
          setModalOpen(false);
          setQuote(null);
          setAmount("");
        }}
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

