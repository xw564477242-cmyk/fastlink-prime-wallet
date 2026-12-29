import { afterEach, expect, it, mock } from "bun:test";
import { createElement } from "../app/node_modules/react/index.js";
import { renderToStaticMarkup } from "../app/node_modules/react-dom/server";
import { readFileSync } from "node:fs";
const app = `${import.meta.dir}/../app`;
let pathname = "/";
let session: any = { actorId: "synthetic-c-user", tenantId: "synthetic-c-tenant", customerId: "synthetic-c-customer", environment: "TEST", expiresAt: "2099-01-01T00:00:00Z" };
let checking = false;
const runtime: any = { environment: "TEST", error: null };
let calls = 0;
const originalFetch = globalThis.fetch;
globalThis.fetch = (async () => { calls++; throw Error("REAL_FETCH_FORBIDDEN"); }) as typeof fetch;
mock.module("@tanstack/react-router", () => ({
  Link: ({ children, to, ...props }: any) => createElement("a", { ...props, href: to }, children),
  useRouterState: ({ select }: any) => select({ location: { pathname } }),
  useRouter: () => ({ invalidate: () => {} }),
  createRootRoute: (options: any) => ({ options }), createFileRoute: () => (options: any) => ({ options }),
  Outlet: () => createElement("div", { "data-testid": "approved-outlet" }, "APPROVED_OUTLET"),
  HeadContent: () => null, Scripts: () => null,
}));
mock.module(`${app}/src/lib/i18n.tsx`, () => ({ useLang: () => ({ t: (key: string) => key }), LanguageProvider: ({ children }: any) => children }));
mock.module(`${app}/src/lib/backend-session.tsx`, () => ({ useBackendSession: () => ({ session, checking, error: null, invalidate: () => {} }), BackendSessionProvider: ({ children }: any) => children }));
mock.module(`${app}/src/lib/backend-api.ts`, () => ({ backendRuntime: runtime, backendApi: {}, WALLET_TRANSACTION_STATUSES: [] }));
mock.module(`${app}/src/hooks/use-home-wallet-balances.ts`, () => ({ useHomeWalletBalances: () => ({ accounts: [{ assetCode: "USD", availableBalance: "123456789012345678.12345678" }], canRefresh: true, refresh: () => {}, loading: false }) }));
mock.module(`${app}/src/components/FrontendScope.tsx`, () => ({ FrontendScope: ({ children }: any) => children }));
const { MobileShell } = await import(`${app}/src/components/MobileShell.tsx`);
const { HomePage } = await import(`${app}/src/routes/index.tsx`);
const { SessionBoundary } = await import(`${app}/src/routes/__root.tsx`);
const { clientRequestAllowed } = await import(`${app}/src/lib/launch-readonly-policy.ts`);
const html = (Component: any) => renderToStaticMarkup(createElement(Component));
afterEach(() => { pathname = "/"; checking = false; runtime.error = null; session = { actorId: "synthetic-c-user", tenantId: "synthetic-c-tenant", customerId: "synthetic-c-customer", environment: "TEST", expiresAt: "2099-01-01T00:00:00Z" }; });
it("C shell retains exactly six navigation links and order", () => {
  const out = html(MobileShell); const links = [...out.matchAll(/href="([^"]+)"/g)].map(x => x[1]);
  expect(links).toEqual(["/", "/assets/digital", "/convert", "/pay", "/cards", "/profile"]);
  expect(out).toContain("grid-cols-6");
});
it("C home retains three MiniStats inside total frame and no invented aggregate", () => {
  const out = html(HomePage); expect(out).toContain("mx-6 mt-6 overflow-hidden rounded-3xl bg-gradient-card p-6 shadow-card");
  expect(out.match(/group rounded-2xl bg-background\/40/g)?.length).toBe(3);
  expect(out).toContain("123456789012345678.12345678 USD"); expect(out).toContain("Unavailable"); expect(calls).toBe(0);
  expect(out.match(/flex flex-col items-center gap-2 rounded-2xl bg-surface py-4/g)?.length).toBe(6);
});
for (const route of ["/profile", "/convert", "/pay", "/transfer", "/deposit", "/withdraw", "/connect"]) {
  it(`actual production boundary rejects ${route} without requests and keeps C shell`, () => {
    pathname = route; const out = html(SessionBoundary); expect(out).toContain("当前业务未开放"); expect(out).not.toContain("APPROVED_OUTLET"); expect(out).toContain("grid-cols-6"); expect(calls).toBe(0);
  });
}
it("actual production boundary permits wallet queries and unauthenticated auth only", () => {
  pathname = "/assets/fiat"; expect(html(SessionBoundary)).toContain("APPROVED_OUTLET");
  session = null; expect(html(SessionBoundary)).toContain("Backend session required");
  pathname = "/auth"; expect(html(SessionBoundary)).toContain("APPROVED_OUTLET");
});
it("invalid environment and pending session never expose the data outlet", () => {
  runtime.error = "INVALID_RUNTIME"; expect(html(SessionBoundary)).toContain("环境配置错误");
  runtime.error = null; checking = true; expect(html(SessionBoundary)).not.toContain("APPROVED_OUTLET");
});
it("preview mode still rejects registration, KYC, FX and funds requests", () => {
  for (const [path, method] of [["/v1/auth/register", "POST"], ["/v1/wallet/transfers", "POST"], ["/v1/wallet/fx/quotes", "POST"], ["/v1/kyc/status", "GET"], ["/v1/cards/id1/freeze", "POST"]]) expect(clientRequestAllowed(path, method)).toBe(false);
  expect(clientRequestAllowed("/v1/wallet/balances", "GET")).toBe(true);
});
it("C stylesheet source excludes restored asset-tile layout", () => {
  const css = readFileSync(`${app}/src/styles.css`, "utf8"); expect(css).not.toContain("asset-tile-grid"); expect(css).toContain("--primary: oklch(0.78 0.16 145)");
});
