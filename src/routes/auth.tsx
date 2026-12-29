import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { MobileShell, StatusBar } from "@/components/MobileShell";
import { WalletAuthForm } from "@/components/WalletAuthForm";
import { useBackendSession } from "@/lib/backend-session";
import { clientRequestAllowed } from "@/lib/launch-readonly-policy";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ title: "FastLink — 登录" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { connect, session } = useBackendSession();
  return (
    <MobileShell>
      <StatusBar title="账户" />
      <main className="px-6 pt-6">
        <div
          translate="no"
          className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-gradient-primary font-display text-lg font-bold text-primary-foreground shadow-glow"
        >
          FL
        </div>
        <h1 className="mt-4 text-center font-display text-2xl font-bold">欢迎使用 FastLink</h1>
        <WalletAuthForm
          loginAllowed={clientRequestAllowed("/v1/auth/login", "POST")}
          registrationAllowed={clientRequestAllowed("/v1/auth/register", "POST")}
          authenticate={connect}
          onAuthenticated={() => {
            void navigate({ to: "/cards", replace: true });
          }}
        />
        {session && <p className="mt-4 text-xs">已登录工作区 {session.tenantId}</p>}
      </main>
    </MobileShell>
  );
}
