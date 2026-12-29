import { useEffect, useRef, useState, type FormEvent } from "react";
import { backendAccountSecurityApi, BackendApiError, type BackendSession } from "@/lib/backend-api";
import { validDisplayName, type AccountProfile } from "@/lib/account-security-contract";

export function AccountProfileEditor({
  session,
  onUnauthorized,
}: {
  session: BackendSession;
  onUnauthorized: (session: BackendSession) => void;
}) {
  const [loaded, setLoaded] = useState<{ session: BackendSession; profile: AccountProfile } | null>(
    null,
  );
  const [draft, setDraft] = useState<{ session: BackendSession; name: string } | null>(null);
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const active = useRef<AbortController | null>(null),
    current = useRef(session);
  current.current = session;
  const unauthorized = useRef(onUnauthorized);
  unauthorized.current = onUnauthorized;
  const profile = loaded?.session === session ? loaded.profile : null;
  const name = draft?.session === session ? draft.name : "";
  function fail(error: unknown, captured: BackendSession) {
    if (current.current !== captured) return;
    if (error instanceof BackendApiError && (error.status === 401 || error.status === 403)) {
      setLoaded(null);
      setDraft(null);
      if (error.status === 401) unauthorized.current(captured);
      setMessage("资料访问已失效，已清除当前资料。");
    } else setMessage("资料读写未确认，请手动重新读取；不会自动重放保存。");
  }
  async function load(captured: BackendSession, signal: AbortSignal) {
    if (signal.aborted || current.current !== captured)
      throw new DOMException("Scope changed", "AbortError");
    const p = await backendAccountSecurityApi.profile(captured, signal);
    if (!signal.aborted && current.current === captured) {
      setLoaded({ session: captured, profile: p });
      setDraft({ session: captured, name: p.displayName ?? "" });
    }
    return p;
  }
  useEffect(() => {
    const controller = new AbortController();
    active.current = controller;
    setLoaded(null);
    setDraft(null);
    setMessage("");
    setBusy(true);
    void load(session, controller.signal)
      .catch((error) => {
        if (!controller.signal.aborted) fail(error, session);
      })
      .finally(() => {
        if (!controller.signal.aborted && current.current === session) {
          active.current = null;
          setBusy(false);
        }
      });
    return () => {
      controller.abort();
      active.current?.abort();
      active.current = null;
    };
  }, [session]);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (
      active.current ||
      current.current !== session ||
      !profile ||
      loaded?.session !== session ||
      draft?.session !== session ||
      !validDisplayName(name)
    )
      return;
    const captured = session,
      controller = new AbortController();
    active.current = controller;
    setBusy(true);
    setMessage("");
    try {
      const requestedName = name.normalize("NFC").trim();
      const updated = await backendAccountSecurityApi.updateProfile(
        captured,
        { displayName: requestedName },
        profile.version,
        controller.signal,
      );
      if (controller.signal.aborted || current.current !== captured) return;
      if (updated.displayName !== requestedName || updated.version !== profile.version + 1)
        throw Error("资料更新确认与期望版本不匹配");
      const reread = await load(captured, controller.signal);
      if (reread.version !== updated.version || reread.displayName !== requestedName)
        throw Error("资料持久化读回不一致");
      if (!controller.signal.aborted && current.current === captured)
        setMessage("资料已保存并重新读取。");
    } catch (error) {
      if (!controller.signal.aborted) fail(error, captured);
    } finally {
      if (!controller.signal.aborted && current.current === captured) {
        active.current = null;
        setBusy(false);
      }
    }
  }
  return (
    <section aria-label="账户资料编辑" className="space-y-3 px-5 py-4">
      <h3 className="font-semibold">账户资料</h3>
      {profile && (
        <>
          <p className="text-xs">
            法定/KYC姓名：
            {[profile.firstName, profile.lastName].filter(Boolean).join(" ") || "未提供"}（只读）
          </p>
          <p className="text-xs">
            邮箱：{profile.emailMasked ?? "未提供"} · 验证状态：{profile.emailVerification}
          </p>
          <p className="text-xs">邮箱、手机号需独立验证，本页不能修改。</p>
          <form onSubmit={(event) => void save(event)} aria-busy={busy}>
            <label>
              显示名称
              <input
                aria-label="显示名称"
                className="mt-1 w-full rounded-xl border border-border bg-surface p-3"
                value={name}
                onChange={(e) => setDraft({ session, name: e.target.value })}
                disabled={busy}
                maxLength={160}
              />
            </label>
            <p className="text-xs">仅修改显示名称，不修改法定姓名或KYC。</p>
            <button type="submit" disabled={busy || !validDisplayName(name)}>
              保存资料
            </button>
          </form>
        </>
      )}
      {busy && <p role="status">正在处理…</p>}
      {message && <p role="status">{message}</p>}
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (active.current || current.current !== session) return;
          const controller = new AbortController();
          active.current = controller;
          setBusy(true);
          setMessage("");
          void load(session, controller.signal)
            .catch((error) => {
              if (!controller.signal.aborted) fail(error, session);
            })
            .finally(() => {
              if (!controller.signal.aborted && current.current === session) {
                active.current = null;
                setBusy(false);
              }
            });
        }}
      >
        重新读取资料
      </button>
    </section>
  );
}
