import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, ChevronLeft, Lock, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { ActionModal, type ActionState } from "@/components/ActionModal";
import { useLang } from "@/lib/i18n";
import { formatAmount, isPositive } from "@/lib/decimal";
import { KYC_LEVELS } from "@/config/app.config";
import { kycData, type KycProfile } from "@/lib/data-source";
import { useMockSession } from "@/lib/mock-session";
import { maskEmail, maskPhone } from "@/lib/mask";

export const Route = createFileRoute("/kyc")({
  head: () => ({
    meta: [
      { title: "FastLink Prime — 身份认证" },
      { name: "description", content: "三级 KYC 认证等级、解锁业务、手续费与限额说明。" },
      { property: "og:title", content: "FastLink Prime — 身份认证" },
      { property: "og:description", content: "三级认证等级对应解锁业务、手续费差异与交易限额。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: KycPage,
});

function KycPage() {
  const { t } = useLang();
  const { user, setKycLevel } = useMockSession();
  const [profile, setProfile] = useState<KycProfile | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [modal, setModal] = useState<ActionState | null>(null);

  useEffect(() => {
    void kycData.getProfile().then(setProfile);
  }, []);

  const current = user?.kycLevel ?? profile?.level ?? 0;

  return (
    <MobileShell>
      <StatusBar title={t("p0c.kyc.title")} />
      <div className="px-6 pt-2">
        <Link to="/profile" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> {t("p0b.back")}
        </Link>
        <h1 className="mt-3 font-display text-2xl font-bold">{t("p0c.kyc.title")}</h1>
        <p className="mt-1 text-xs text-muted-foreground">{t("p0c.kyc.subtitle")}</p>
      </div>

      <div className="mx-6 mt-5 rounded-3xl bg-gradient-card p-5 shadow-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{t("p0c.kyc.current")}</p>
            <p className="mt-1 font-display text-2xl font-bold">
              {t("p0c.kyc.level", { level: current })}
            </p>
          </div>
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/15">
            <ShieldCheck className="h-6 w-6 text-primary" />
          </div>
        </div>
        {profile && (
          <div className="mt-4 space-y-1.5 rounded-2xl bg-surface/60 p-4 text-[11px]">
            <p className="text-muted-foreground">{t("p0c.kyc.contact")}</p>
            <p translate="no" className="font-semibold">
              {maskPhone(profile.maskedPhone)}
            </p>
            <p translate="no" className="font-semibold">
              {maskEmail(profile.maskedEmail)}
            </p>
            <p className="pt-1 text-muted-foreground">
              {t(`p0c.kyc.status.${profile.status === "none" ? "pending" : profile.status}`)}
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 space-y-3 px-6 pb-10">
        {KYC_LEVELS.map((lv) => {
          const unlocked = current >= lv.level;
          return (
            <div
              key={lv.level}
              className={`rounded-3xl border p-5 ${
                unlocked ? "border-primary/40 bg-primary/5" : "border-border/50 bg-surface/50"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-display text-sm font-bold">
                    {t("p0c.kyc.level", { level: lv.level })} · {t(`p0c.kyc.${lv.key}`)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {t("p0c.kyc.fees")} ×{lv.feeRateMultiplier}
                  </p>
                </div>
                {unlocked ? (
                  <CheckCircle2 className="h-5 w-5 text-primary" />
                ) : (
                  <Lock className="h-5 w-5 text-muted-foreground" />
                )}
              </div>

              <p className="mt-4 text-[11px] font-semibold text-muted-foreground">
                {t("p0c.kyc.unlocks")}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {lv.unlocks.map((f) => (
                  <span
                    key={f}
                    className="rounded-full bg-surface/80 px-2.5 py-1 text-[10px] font-medium"
                  >
                    {t(`p0c.kyc.feature.${f}`)}
                  </span>
                ))}
              </div>

              <p className="mt-4 text-[11px] font-semibold text-muted-foreground">
                {t("p0c.kyc.limits")}
              </p>
              <div className="mt-2 space-y-1.5 text-[11px]">
                <LimitRow label={t("p0c.kyc.limit.convert")} value={lv.limits.convertPerTx} />
                <LimitRow label={t("p0c.kyc.limit.withdraw")} value={lv.limits.withdrawDaily} />
                <LimitRow label={t("p0c.kyc.limit.cardTopUp")} value={lv.limits.cardTopUpDaily} />
              </div>

              {!unlocked && (
                <button
                  onClick={() => {
                    setTarget(lv.level);
                    setModal("review");
                  }}
                  className="mt-4 w-full rounded-2xl bg-gradient-primary py-3 font-display text-sm font-semibold text-primary-foreground shadow-glow"
                >
                  {t("p0c.kyc.apply", { level: lv.level })}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <ActionModal
        open={modal !== null}
        state={modal ?? "review"}
        onClose={() => setModal(null)}
        title={
          modal === "success"
            ? t("p0c.kyc.applied")
            : t("p0c.kyc.apply", { level: target ?? 0 })
        }
        description={modal === "success" ? t("p0c.kyc.status.pending") : t("p0c.kyc.subtitle")}
        onConfirm={() => {
          setModal("pending");
          void (async () => {
            if (target) {
              const next = await kycData.submitLevel(target);
              setProfile(next);
              setKycLevel(target);
            }
            setModal("success");
          })();
        }}
        onSuccess={() => setModal(null)}
      />
    </MobileShell>
  );
}

function LimitRow({ label, value }: { label: string; value: string }) {
  const { t } = useLang();
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span translate="no" className="font-semibold tabular-nums">
        {isPositive(value) ? formatAmount(value, 0) : t("p0c.kyc.locked")}
      </span>
    </div>
  );
}

