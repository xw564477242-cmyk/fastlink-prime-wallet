import { useEffect, useRef, useState } from "react";

type Props = {
  signedIn: boolean;
  refresh: () => Promise<void>;
  disconnect: () => Promise<void>;
  onSignedOut: () => void;
};

export function WalletSessionActions({ signedIn, refresh, disconnect, onSignedOut }: Props) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const active = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function run(action: "refresh" | "logout") {
    if (active.current || !signedIn) return;
    active.current = true;
    setBusy(true);
    setMessage(null);
    try {
      if (action === "refresh") {
        await refresh();
        if (mounted.current) setMessage("会话已更新。");
      } else {
        await disconnect();
        if (mounted.current) onSignedOut();
      }
    } catch {
      // The provider clears local authority on logout failure, but server revocation
      // is unconfirmed. Keep this distinction visible and never retry a write.
      if (mounted.current)
        setMessage(
          action === "logout"
            ? "本地会话已退出，服务端注销未确认。请在共享设备上关闭浏览器。"
            : "无法更新会话，请检查网络或重新登录。",
        );
    } finally {
      active.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <div className="space-y-3 p-4" aria-busy={busy}>
      <button
        type="button"
        disabled={busy || !signedIn}
        onClick={() => void run("refresh")}
        className="w-full rounded-xl border border-border p-3 text-sm disabled:opacity-50"
      >
        更新登录会话
      </button>
      <button
        type="button"
        disabled={busy || !signedIn}
        onClick={() => void run("logout")}
        className="w-full rounded-xl border border-border p-3 text-sm text-destructive disabled:opacity-50"
      >
        退出登录
      </button>
      {message && (
        <p role="status" className="text-xs">
          {message}
        </p>
      )}
    </div>
  );
}
