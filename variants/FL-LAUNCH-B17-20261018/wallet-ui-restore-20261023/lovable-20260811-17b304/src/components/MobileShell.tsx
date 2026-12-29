import { Link, useRouterState } from "@tanstack/react-router";
import { Home, ArrowLeftRight, QrCode, CreditCard, User } from "lucide-react";
import type { ReactNode } from "react";
import { useLang } from "@/lib/i18n";
import { FULLSCREEN_ROUTES } from "@/config/app.config";

/** 誓词 §4：底部导航严格 5 Tab，资产为首页二级页面，禁止恢复 6 Tab。 */
const tabs = [
  { to: "/", key: "nav.home", icon: Home },
  { to: "/convert", key: "nav.convert", icon: ArrowLeftRight },
  { to: "/pay", key: "nav.pay", icon: QrCode },
  { to: "/cards", key: "nav.cards", icon: CreditCard },
  { to: "/profile", key: "nav.profile", icon: User },
] as const;

export function MobileShell({
  children,
  hideNav,
}: {
  children: ReactNode;
  /** 全屏业务页面（充值/提现/兑换/KYC/登录等）隐藏底部导航 */
  hideNav?: boolean;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useLang();
  const fullscreen = hideNav ?? FULLSCREEN_ROUTES.some((r) => pathname === r);

  return (
    <div
      translate="no"
      className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-background text-foreground"
    >
      <div className={`flex-1 overflow-y-auto ${fullscreen ? "pb-10" : "pb-28"}`}>{children}</div>
      {!fullscreen && (
      <nav className="fixed bottom-0 left-1/2 z-50 flex w-full max-w-md -translate-x-1/2 border-t border-border/60 bg-surface/95 backdrop-blur-xl">
        <div className="grid w-full grid-cols-5 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2">
          {tabs.map((tab) => {
            const active =
              tab.to === "/" ? pathname === "/" || pathname.startsWith("/assets/") : pathname === tab.to;
            const Icon = tab.icon;
            const label = t(tab.key);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className="flex flex-col items-center justify-center gap-1 rounded-2xl py-1.5 text-[10px] font-medium leading-4 transition-colors"
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-2xl transition-all ${
                    active ? "bg-primary/12 text-primary" : "text-muted-foreground"
                  }`}
                >
                  <Icon className="h-[1.125rem] w-[1.125rem]" strokeWidth={active ? 2.4 : 1.9} />
                </div>
                <span className={`w-full truncate px-0.5 text-center ${active ? "text-primary" : "text-muted-foreground"}`}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
        <div className="pointer-events-none absolute inset-x-0 -top-6 h-6 bg-gradient-to-t from-background to-transparent" />
      </nav>
      )}
    </div>
  );
}

export function StatusBar({ title, right }: { title?: string; right?: ReactNode }) {
  return (
    <div className="fl-page flex items-center justify-between pt-5 pb-2">
      <div translate="no" className="text-[11px] font-medium tabular-nums text-muted-foreground/70">
        9:41
      </div>
      {title && (
        <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {title}
        </div>
      )}
      <div className="flex items-center gap-1 text-muted-foreground/70">
        <div className="h-1.5 w-1.5 rounded-full bg-primary" />
        <div className="h-1.5 w-4 rounded-sm border border-current" />
      </div>
      {right}
    </div>
  );
}


