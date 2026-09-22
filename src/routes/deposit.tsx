import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { BackendApiError, backendApi, backendRuntime } from "@/lib/backend-api";
import { useBackendSession } from "@/lib/backend-session";
import {
  beginCregisDepositAttempt,
  browserCregisDepositAttemptStorage,
  clearCregisDepositAttempt,
  loadCregisDepositAttempt,
  markCregisDepositAttemptCreated,
  markCregisDepositAttemptUncertain,
  type CregisDepositAttempt,
} from "@/lib/cregis-deposit-attempt";
import {
  CREGIS_DEPOSIT_NETWORK_ID,
  CREGIS_DEPOSIT_NETWORK_LABEL,
  cregisDepositStatusLabel,
  validateCregisDepositInput,
  type CregisCreatedDeposit,
  type CregisDepositInput,
} from "@/lib/cregis-deposit-contract";
import { cregisDepositCreateEnabled } from "@/lib/cregis-deposit-runtime";

export const Route = createFileRoute("/deposit")({ component: DepositPage });

type DepositView = {
  scope: string;
  order: CregisCreatedDeposit | null;
  input: CregisDepositInput | null;
  message: string | null;
  uncertain: boolean;
};

export function DepositPage() {
  const { checking, session, invalidate } = useBackendSession();
  const createEnabled = cregisDepositCreateEnabled();
  const sessionAuthority = session
    ? JSON.stringify([
        session.actorId,
        session.tenantId,
        session.customerId,
        session.environment,
        session.expiresAt,
      ])
    : null;
  const sessionEpoch = useRef({ authority: sessionAuthority, generation: 0 });
  if (sessionEpoch.current.authority !== sessionAuthority) {
    sessionEpoch.current = {
      authority: sessionAuthority,
      generation: sessionEpoch.current.generation + 1,
    };
  }
  const scope =
    session &&
    !checking &&
    backendRuntime.error === null &&
    backendRuntime.apiUrl === "/api" &&
    backendRuntime.environment === "SANDBOX" &&
    session.environment === "SANDBOX" &&
    typeof session.expiresAt === "string" &&
    Date.parse(session.expiresAt) > Date.now()
      ? JSON.stringify([
          sessionEpoch.current.generation,
          session.actorId,
          session.tenantId,
          session.customerId,
          session.environment,
          session.expiresAt,
        ])
      : null;
  const persistenceActorId = session?.actorId ?? null;
  const persistenceTenantId = session?.tenantId ?? null;
  const persistenceCustomerId = session?.customerId ?? null;
  const persistenceEnvironment = session?.environment ?? null;
  const persistenceScope = useMemo(
    () =>
      persistenceEnvironment === "SANDBOX" &&
      persistenceActorId &&
      persistenceTenantId &&
      persistenceCustomerId
        ? {
            environment: "SANDBOX" as const,
            actorId: persistenceActorId,
            tenantId: persistenceTenantId,
            customerId: persistenceCustomerId,
          }
        : null,
    [persistenceActorId, persistenceCustomerId, persistenceEnvironment, persistenceTenantId],
  );
  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const active = useRef<AbortController | null>(null);
  const attempt = useRef<CregisDepositAttempt | null>(null);
  const mounted = useRef(false);
  const [busy, setBusy] = useState<"creating" | "querying" | null>(null);
  const [networkId] = useState(CREGIS_DEPOSIT_NETWORK_ID);
  const [amount, setAmount] = useState("");
  const [review, setReview] = useState(false);
  const [orderStatusVerified, setOrderStatusVerified] = useState(false);
  const [view, setView] = useState<DepositView | null>(null);
  const [recovery, setRecovery] = useState<{
    scope: string;
    status: "checking" | "ready" | "blocked";
  } | null>(null);
  const currentView = scope && view?.scope === scope ? view : null;
  const recoveryReady = !!scope && recovery?.scope === scope && recovery.status === "ready";

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      active.current?.abort();
      active.current = null;
    };
  }, []);

  useEffect(() => {
    active.current?.abort();
    active.current = null;
    attempt.current = null;
    setReview(false);
    setOrderStatusVerified(false);
    setBusy(null);
    setView(null);
    if (!scope || !persistenceScope) {
      setRecovery(null);
      return;
    }
    setRecovery({ scope, status: "checking" });
    const stored = loadCregisDepositAttempt(browserCregisDepositAttemptStorage(), persistenceScope);
    if (stored.kind === "blocked") {
      setRecovery({ scope, status: "blocked" });
      setView({
        scope,
        order: null,
        input: null,
        message: stored.message,
        uncertain: true,
      });
      return;
    }
    setRecovery({ scope, status: "ready" });
    if (stored.kind === "empty") return;
    attempt.current = stored.attempt;
    setAmount(stored.attempt.input.amount);
    if (stored.attempt.order) {
      // Cached payment details remain hidden until this mount verifies the order.
      setView({
        scope,
        order: stored.attempt.order,
        input: stored.attempt.input,
        message: "已恢复此前创建的充值订单，状态待核验。请手动刷新订单状态。",
        uncertain: false,
      });
    } else {
      setView({
        scope,
        order: null,
        input: stored.attempt.input,
        message: "充值请求结果待确认。当前没有可查询的订单号，已阻止再次创建。",
        uncertain: true,
      });
    }
  }, [persistenceScope, scope]);

  const canCommit = (requestScope: string, controller: AbortController) =>
    mounted.current &&
    scopeRef.current === requestScope &&
    active.current === controller &&
    !controller.signal.aborted;

  const startReview = () => {
    if (
      !createEnabled ||
      !scope ||
      !recoveryReady ||
      active.current ||
      currentView?.order ||
      currentView?.uncertain
    )
      return;
    try {
      validateCregisDepositInput(networkId, amount);
      setView(null);
      setReview(true);
    } catch (reason) {
      setView({
        scope,
        order: null,
        input: null,
        message: reason instanceof Error ? reason.message : "请输入有效的充值信息",
        uncertain: false,
      });
    }
  };

  const createDeposit = async () => {
    // This ref locks synchronously; state alone cannot stop two same-tick clicks.
    if (
      !cregisDepositCreateEnabled() ||
      !scope ||
      !session ||
      !persistenceScope ||
      !recoveryReady ||
      active.current ||
      currentView?.order ||
      currentView?.uncertain
    )
      return;
    let input: CregisDepositInput;
    try {
      input = validateCregisDepositInput(networkId, amount);
    } catch {
      setReview(false);
      return;
    }
    const storage = browserCregisDepositAttemptStorage();
    try {
      attempt.current = beginCregisDepositAttempt(
        storage,
        persistenceScope,
        input,
        crypto.randomUUID(),
      );
    } catch (reason) {
      setReview(false);
      setRecovery({ scope, status: "blocked" });
      setView({
        scope,
        order: null,
        input,
        message: reason instanceof Error ? reason.message : "无法安全保存充值尝试，已阻止创建。",
        uncertain: true,
      });
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setReview(false);
    setBusy("creating");
    try {
      const order = await backendApi.createCregisDeposit(
        session,
        input,
        attempt.current.idempotencyKey,
        controller.signal,
      );
      if (canCommit(scope, controller)) {
        setOrderStatusVerified(true);
        try {
          attempt.current = markCregisDepositAttemptCreated(storage, attempt.current, order);
          setView({ scope, order, input, message: null, uncertain: false });
        } catch (reason) {
          setRecovery({ scope, status: "blocked" });
          setView({
            scope,
            order,
            input,
            message:
              reason instanceof Error
                ? reason.message
                : "订单已返回，但本地恢复信息保存失败。请勿再次创建。",
            uncertain: true,
          });
        }
      }
    } catch (reason) {
      if (!canCommit(scope, controller)) return;
      if (reason instanceof BackendApiError && reason.status === 401) {
        setOrderStatusVerified(false);
        invalidate(session, "EXPLICIT_401");
        setView(null);
      } else {
        setOrderStatusVerified(false);
        // An ambiguous failure can occur after the backend persisted an order.
        const uncertain =
          !(reason instanceof BackendApiError) ||
          [0, 408, 409].includes(reason.status) ||
          reason.status >= 500;
        const message =
          reason instanceof BackendApiError && reason.status === 403
            ? "无权执行此操作。"
            : reason instanceof BackendApiError && reason.status === 503
              ? "充值服务暂不可用，结果未确认。请勿重复提交，联系管理员核对订单。"
              : uncertain
                ? "请求结果未确认。请勿重复提交，联系管理员核对订单。"
                : "充值请求未完成，请核对输入及服务状态。";
        if (uncertain) {
          try {
            if (attempt.current) {
              attempt.current = markCregisDepositAttemptUncertain(storage, attempt.current);
            }
          } catch {
            // The pre-send SENDING record remains a safe blocking state.
          }
        } else {
          try {
            clearCregisDepositAttempt(storage, persistenceScope);
            attempt.current = null;
          } catch (storageError) {
            setRecovery({ scope, status: "blocked" });
            setView({
              scope,
              order: null,
              input,
              message:
                storageError instanceof Error
                  ? storageError.message
                  : "无法确认本地未决状态已清除，已阻止再次创建。",
              uncertain: true,
            });
            return;
          }
        }
        setView({ scope, order: null, input, message, uncertain });
      }
    } finally {
      if (canCommit(scope, controller)) setBusy(null);
      if (active.current === controller) active.current = null;
    }
  };

  const refreshOrder = async () => {
    if (!scope || !session || active.current || !currentView?.order || !currentView.input) return;
    const original = currentView.order;
    const input = currentView.input;
    const controller = new AbortController();
    active.current = controller;
    setOrderStatusVerified(false);
    setBusy("querying");
    try {
      const queried = await backendApi.cregisDepositOrder(
        session,
        original.localOrderId,
        input,
        controller.signal,
      );
      if (canCommit(scope, controller)) {
        const order = {
          ...queried,
          checkoutUrl: original.checkoutUrl,
          paymentAddress: original.paymentAddress,
        };
        let message: string | null = null;
        try {
          if (attempt.current) {
            attempt.current = markCregisDepositAttemptCreated(
              browserCregisDepositAttemptStorage(),
              attempt.current,
              order,
            );
          }
        } catch (reason) {
          setRecovery({ scope, status: "blocked" });
          message =
            reason instanceof Error
              ? reason.message
              : "订单已更新，但本地恢复信息保存失败。请勿再次创建。";
        }
        setOrderStatusVerified(true);
        setView({ scope, input, order, message, uncertain: message !== null });
      }
    } catch (reason) {
      if (!canCommit(scope, controller)) return;
      if (reason instanceof BackendApiError && reason.status === 401) {
        setOrderStatusVerified(false);
        invalidate(session, "EXPLICIT_401");
        setView(null);
      } else {
        setOrderStatusVerified(false);
        setView({
          scope,
          order: original,
          input,
          uncertain: false,
          message:
            reason instanceof BackendApiError && reason.status === 403
              ? "无权查询订单。"
              : "订单状态暂不可用，请稍后手动刷新。",
        });
      }
    } finally {
      if (canCommit(scope, controller)) setBusy(null);
      if (active.current === controller) active.current = null;
    }
  };

  const disabled =
    !createEnabled ||
    !scope ||
    !recoveryReady ||
    busy !== null ||
    currentView?.order != null ||
    currentView?.uncertain;
  return (
    <MobileShell>
      <StatusBar title="USDT 充值" />
      <main className="space-y-4 px-6 pb-10 pt-2">
        <Link to="/" className="inline-flex items-center gap-1 text-xs text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> Home
        </Link>
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>USDT 充值</CardTitle>
              <Badge variant="outline">{backendRuntime.environment ?? "环境未配置"}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {!scope && (
              <p role="alert" className="text-sm text-muted-foreground">
                请先验证 SANDBOX 会话。
              </p>
            )}
            {scope && !createEnabled && (
              <p role="status" className="text-sm text-muted-foreground">
                充值订单创建暂不可用；已有订单仍可查询。
              </p>
            )}
            <label htmlFor="deposit-network" className="block text-sm">
              充值网络
            </label>
            <Input
              id="deposit-network"
              value={networkId}
              readOnly
              aria-describedby="deposit-network-description"
              autoComplete="off"
            />
            <p id="deposit-network-description" className="text-xs text-muted-foreground">
              {CREGIS_DEPOSIT_NETWORK_LABEL}
            </p>
            <label htmlFor="deposit-amount" className="block text-sm">
              充值金额（USDT）
            </label>
            <Input
              id="deposit-amount"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              disabled={!!disabled}
              inputMode="decimal"
              autoComplete="off"
              placeholder="输入金额"
            />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>充值须知</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            仅使用订单返回的付款信息；创建订单或支付状态确认都不代表钱包余额已入账。
            请求结果不明时请勿重复提交。
          </CardContent>
        </Card>
        <Button className="w-full" disabled={!!disabled} onClick={startReview}>
          确认充值
        </Button>
        <Card>
          <CardHeader>
            <CardTitle>付款信息及订单状态</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {currentView?.message && <p role="alert">{currentView.message}</p>}
            {busy === "creating" && <p role="status">正在创建订单，请勿重复操作。</p>}
            {!currentView?.order && busy !== "creating" && !currentView?.message && (
              <p className="text-muted-foreground">暂无订单或付款信息。</p>
            )}
            {currentView?.order && (
              <>
                <p>
                  订单状态：
                  {orderStatusVerified
                    ? cregisDepositStatusLabel(currentView.order.status)
                    : "状态待核验"}
                </p>
                <p>订单号：{currentView.order.localOrderId}</p>
                <p>
                  金额：{currentView.order.amount} {currentView.order.assetCode}
                </p>
                <p>网络：{currentView.order.networkId}</p>
                {orderStatusVerified &&
                ["CREATED", "PENDING"].includes(currentView.order.status) ? (
                  <>
                    <p className="break-all">收款地址：{currentView.order.paymentAddress ?? "—"}</p>
                    <p className="break-all">付款链接：{currentView.order.checkoutUrl ?? "—"}</p>
                    {(!currentView.order.checkoutUrl || !currentView.order.paymentAddress) && (
                      <p role="status">付款信息不完整，请勿凭空猜测或重复创建订单。</p>
                    )}
                  </>
                ) : orderStatusVerified ? (
                  <p role="status">当前订单状态下不再展示付款信息。</p>
                ) : (
                  <p role="status">状态待核验，付款地址和付款链接暂不展示。</p>
                )}
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy !== null}
                  onClick={() => void refreshOrder()}
                >
                  {busy === "querying" ? "查询中…" : "刷新订单状态"}
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      </main>
      <Dialog
        open={review}
        onOpenChange={(open) => {
          if (busy === null) setReview(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>确认创建充值订单</DialogTitle>
            <DialogDescription>核对网络和金额。创建成功不代表到账，不自动重试。</DialogDescription>
          </DialogHeader>
          <p className="text-sm">
            {networkId} · {amount} USDT
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setReview(false)} disabled={busy !== null}>
              取消
            </Button>
            <Button
              onClick={() => void createDeposit()}
              disabled={busy !== null || !scope || !createEnabled || !recoveryReady}
            >
              创建订单
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </MobileShell>
  );
}
