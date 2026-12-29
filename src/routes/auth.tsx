import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { WalletAuthForm } from "@/components/WalletAuthForm";
import { useBackendSession } from "@/lib/backend-session";
import { clientRequestAllowed } from "@/lib/launch-readonly-policy";
import { useEffect, useState } from "react";
import { PasswordRecoveryForm } from "@/components/PasswordRecoveryForm";
import { consumeResetFragment } from "@/lib/account-security-contract";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "FastLink — 登录" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { connect, session, invalidate } = useBackendSession();
  const [recover, setRecover] = useState(false),
    [resetToken, setResetToken] = useState("");
  useEffect(() => {
    const token = consumeResetFragment(window.location, window.history);
    if (token) {
      setResetToken(token);
      setRecover(true);
    }
  }, []);
  return (
    <MobileShell>
      <StatusBar title="账户" />
      <main className="px-6 pt-6">
        <h1 className="font-display text-2xl font-bold">欢迎使用 FastLink</h1>
        {recover ? (
          <PasswordRecoveryForm
            initialToken={resetToken}
            onBack={() => {
              setRecover(false);
              setResetToken("");
            }}
            onComplete={() => {
              if (session) invalidate(session, "REVOKED");
              setResetToken("");
            }}
          />
        ) : (
          <>
            <WalletAuthForm
              loginAllowed={clientRequestAllowed("/v1/auth/login", "POST")}
              registrationAllowed={clientRequestAllowed("/v1/auth/register", "POST")}
              authenticate={connect}
              onAuthenticated={() => {
                void navigate({ to: "/cards", replace: true });
              }}
            />
            <button
              type="button"
              className="mt-4 text-sm text-primary"
              onClick={() => setRecover(true)}
            >
              找回密码
            </button>
          </>
        )}
        {session && <p className="mt-4 text-xs">已登录工作区 {session.tenantId}</p>}
      </main>
    </MobileShell>
  );
}
