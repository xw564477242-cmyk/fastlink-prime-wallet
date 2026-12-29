import { useEffect, useRef, useState, type FormEvent } from "react";
import { backendAccountSecurityApi, BackendApiError } from "@/lib/backend-api";

export function PasswordRecoveryForm({
  initialToken = "",
  onBack,
  onComplete,
}: {
  initialToken?: string;
  onBack: () => void;
  onComplete: () => void;
}) {
  const [mode, setMode] = useState<"request" | "confirm">(initialToken ? "confirm" : "request");
  const [tenantId, setTenant] = useState(""),
    [email, setEmail] = useState("");
  const [token, setToken] = useState(initialToken),
    [password, setPassword] = useState(""),
    [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const active = useRef<AbortController | null>(null),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      active.current?.abort();
    };
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (active.current) return;
    if (
      mode === "request" &&
      (!/^[A-Za-z0-9._-]{1,128}$/.test(tenantId.trim()) ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    ) {
      setMessage("请填写有效的工作区和业务邮箱。");
      return;
    }
    if (
      mode === "confirm" &&
      (!/^[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}$/.test(token) ||
        [...password].length < 12 ||
        [...password].length > 128 ||
        password !== confirmation)
    ) {
      setMessage("请检查恢复凭证及两次输入的12–128位新密码。");
      return;
    }
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setMessage("");
    try {
      if (mode === "request") {
        await backendAccountSecurityApi.requestReset(
          { tenantId: tenantId.trim(), email: email.trim().toLowerCase() },
          controller.signal,
        );
        if (mounted.current)
          setMessage(
            "如账号满足条件，将发送后续指引。请查看已验证业务邮箱；重复申请不会锁住正常账号。",
          );
      } else {
        await backendAccountSecurityApi.confirmReset(
          { token, newPassword: password },
          controller.signal,
        );
        if (mounted.current) {
          setToken("");
          setPassword("");
          setConfirmation("");
          setMessage("密码已更新，旧会话已失效，请重新登录。");
          onComplete();
        }
      }
    } catch (error) {
      if (mounted.current && !controller.signal.aborted)
        setMessage(
          error instanceof BackendApiError
            ? error.status === 429
              ? "申请过于频繁，请按服务退避时间等待后手动重试；等待不保证立即成功。"
              : error.code === "AUTH_RESET_INVALID"
                ? "恢复凭证无效、已使用或过期，请重新申请。"
                : error.code === "AUTH_PASSWORD_POLICY"
                  ? "新密码不符合12–128位要求。"
                  : error.status === 503
                    ? "恢复服务尚未开放或暂时不可用；未确认密码变更。"
                    : "恢复请求未确认，请检查输入后手动重试。"
            : "恢复请求未确认，请稍后手动重试。",
        );
    } finally {
      active.current = null;
      if (mounted.current) {
        setBusy(false);
        setPassword("");
        setConfirmation("");
      }
    }
  }
  const field = "mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm";
  return (
    <section aria-label="找回密码" className="mt-5 space-y-4">
      <h2 className="font-semibold">找回密码</h2>
      <p className="text-xs text-muted-foreground">
        仅使用已验证业务邮箱，与 Cloudflare Access 验证码无关。
      </p>
      <form onSubmit={(event) => void submit(event)} className="space-y-3" aria-busy={busy}>
        {mode === "request" ? (
          <>
            <label className="block">
              工作区
              <input
                className={field}
                value={tenantId}
                onChange={(e) => setTenant(e.target.value)}
                maxLength={128}
                required
                disabled={busy}
              />
            </label>
            <label className="block">
              业务邮箱
              <input
                className={field}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={254}
                required
                disabled={busy}
              />
            </label>
          </>
        ) : (
          <>
            <label className="block">
              恢复凭证
              <input
                className={field}
                type="password"
                autoComplete="off"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                maxLength={66}
                required
                disabled={busy}
              />
            </label>
            <label className="block">
              新密码
              <input
                className={field}
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={12}
                maxLength={256}
                required
                disabled={busy}
              />
            </label>
            <label className="block">
              确认新密码
              <input
                className={field}
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                minLength={12}
                maxLength={256}
                required
                disabled={busy}
              />
            </label>
          </>
        )}
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-primary p-3 text-primary-foreground"
        >
          {busy ? "正在处理…" : mode === "request" ? "申请恢复指引" : "确认重置密码"}
        </button>
      </form>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setMode(mode === "request" ? "confirm" : "request");
          setToken("");
          setPassword("");
          setConfirmation("");
          setMessage("");
        }}
      >
        {" "}
        {mode === "request" ? "已有恢复凭证" : "重新申请指引"}
      </button>
      <button type="button" disabled={busy} onClick={onBack}>
        返回登录
      </button>
    </section>
  );
}
