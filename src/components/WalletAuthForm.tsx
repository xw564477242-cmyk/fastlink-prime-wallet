import { useEffect, useRef, useState, type FormEvent } from "react";
import type { BackendCredentials } from "@/lib/backend-api";

type Mode = "login" | "register";
type Props = {
  loginAllowed: boolean;
  registrationAllowed: boolean;
  authenticate: (credentials: BackendCredentials, mode: Mode) => Promise<void>;
  onAuthenticated: () => void;
};

export function WalletAuthForm({
  loginAllowed,
  registrationAllowed,
  authenticate,
  onAuthenticated,
}: Props) {
  const [mode, setMode] = useState<Mode>("login");
  const [tenantId, setTenantId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const allowed = mode === "register" ? registrationAllowed : loginAllowed;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    setError(null);
    if (!allowed) {
      setError("当前版本未开放此操作，请联系服务方。");
      return;
    }
    if (
      !/^[A-Za-z0-9._-]{1,128}$/.test(tenantId.trim()) ||
      email.trim().length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      password.length < 12 ||
      password.length > 128
    ) {
      setError("请填写有效的工作区、邮箱和 12–128 位密码。");
      return;
    }
    if (mode === "register" && password !== confirmation) {
      setError("两次输入的密码不一致。");
      return;
    }
    inFlight.current = true;
    setPending(true);
    try {
      await authenticate(
        { tenantId: tenantId.trim(), email: email.trim().toLowerCase(), password },
        mode,
      );
    } catch {
      if (mounted.current) {
        setError("暂时无法完成认证，请检查信息或稍后重试。");
        setPassword("");
        setConfirmation("");
        setPending(false);
      }
      inFlight.current = false;
      return;
    }
    if (mounted.current) {
      setPassword("");
      setConfirmation("");
      onAuthenticated();
    }
    // A successful form remains locked until navigation/remount.
  }

  function changeMode(next: Mode) {
    if (inFlight.current || (next === "register" && !registrationAllowed)) return;
    setMode(next);
    setPassword("");
    setConfirmation("");
    setError(null);
  }

  const fieldClass = "mt-1 w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm";
  return (
    <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4" aria-busy={pending}>
      {registrationAllowed && (
        <div className="flex gap-2" aria-label="认证方式">
          <button
            type="button"
            disabled={pending}
            aria-pressed={mode === "login"}
            onClick={() => changeMode("login")}
          >
            登录
          </button>
          <button
            type="button"
            disabled={pending}
            aria-pressed={mode === "register"}
            onClick={() => changeMode("register")}
          >
            注册
          </button>
        </div>
      )}
      <label className="block text-xs">
        工作区
        <input
          name="tenantId"
          className={fieldClass}
          value={tenantId}
          onChange={(event) => setTenantId(event.target.value)}
          autoComplete="organization"
          maxLength={128}
          required
          disabled={pending}
        />
      </label>
      <label className="block text-xs">
        邮箱
        <input
          name="email"
          className={fieldClass}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          disabled={pending}
        />
      </label>
      <label className="block text-xs">
        密码
        <input
          name="password"
          className={fieldClass}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          minLength={12}
          maxLength={128}
          required
          disabled={pending}
        />
      </label>
      {mode === "register" && (
        <label className="block text-xs">
          确认密码
          <input
            name="confirmation"
            className={fieldClass}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            type="password"
            autoComplete="new-password"
            minLength={12}
            maxLength={128}
            required
            disabled={pending}
          />
        </label>
      )}
      <button
        type="submit"
        disabled={pending || !allowed}
        className="flex w-full justify-center rounded-2xl bg-primary px-4 py-3 font-semibold text-primary-foreground disabled:opacity-50"
      >
        {pending ? "正在处理…" : mode === "register" ? "创建账户" : "安全登录"}
      </button>
      {!registrationAllowed && (
        <p className="text-xs text-muted-foreground">当前版本仅开放登录。注册请联系服务方。</p>
      )}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </form>
  );
}
