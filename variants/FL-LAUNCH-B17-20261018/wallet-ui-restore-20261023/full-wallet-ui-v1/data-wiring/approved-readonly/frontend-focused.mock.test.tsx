import { afterEach, expect, it, mock } from "bun:test";
import { createElement } from "../../app/node_modules/react/index.js";
import { act, create } from "../../app/node_modules/react-test-renderer/index.js";

const app = `${import.meta.dir}/../../app`;
const session = { actorId: "synthetic-view-user", tenantId: "synthetic-view-tenant", customerId: "synthetic-view-customer", environment: "TEST", expiresAt: "2099-01-01T00:00:00.000Z" };
let currentSession: typeof session | null = session;
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
mock.module(`${app}/src/lib/backend-session.tsx`, () => ({ useBackendSession: () => ({ session: currentSession, invalidate: () => {} }) }));
mock.module("@tanstack/react-router", () => ({ Link: ({ children, to, ...props }: any) => createElement("a", { ...props, href: to }, children) }));
mock.module(`${app}/src/components/MobileShell.tsx`, () => ({ MobileShell: ({ children }: any) => createElement("div", null, children), StatusBar: () => null }));
const { PreviewAssetsPage, PreviewHistoryPage } = await import(`${app}/src/components/WalletPreviewViews.tsx`);
let renderer: any;
const originalFetch = globalThis.fetch;
let calls: string[] = [];
let balanceValue = "123456789012345678.12345678";
let balanceDenied = false;
const transaction = { id: "synthetic-tx-01", type: "TRANSFER", status: "COMPLETED", assetCode: "USD", amount: "0.12345678", direction: "INCOMING", createdAt: "2026-10-20T00:00:00.000Z", updatedAt: "2026-10-20T00:00:00.000Z" };
function stub() {
  calls = [];
  globalThis.fetch = (async (input: any, init?: RequestInit) => {
    const path = String(input);
    calls.push(`${init?.method ?? "GET"} ${path}`);
    if (init?.method && init.method !== "GET") throw new Error("Unexpected write request");
    const headers = { "content-type": "application/json", "x-trace-id": "synthetic-view-trace" };
    if (path.endsWith("/wallet/balances")) return new Response(JSON.stringify(balanceDenied ? { message: "Denied" } : { items: [{ assetCode: "USD", availableBalance: balanceValue, ledgerBalance: balanceValue, pendingBalance: "0", updatedAt: "2026-10-20T00:00:00.000Z" }] }), { status: balanceDenied ? 403 : 200, headers });
    if (path.endsWith("/wallet/assets")) return new Response(JSON.stringify({ environment: "TEST", items: [{ assetCode: "USD", assetClass: "FIAT" }, { assetCode: "USDT", assetClass: "DIGITAL" }] }), { headers });
    if (path.endsWith("/wallet/transactions/synthetic-tx-01")) return new Response(JSON.stringify(transaction), { headers });
    if (path.includes("/wallet/transactions?")) return new Response(JSON.stringify({ items: new URL(path, "https://synthetic.invalid").searchParams.get("type") === "DEPOSIT" ? [] : [transaction], nextCursor: null }), { headers });
    throw new Error(`Unapproved request ${path}`);
  }) as typeof fetch;
}
async function mount(component: any, props = {}) {
  stub();
  await act(async () => { renderer = create(createElement(component, props)); });
}
const renderedText = (value: any): string => typeof value === "string" ? value : Array.isArray(value) ? value.map(renderedText).join("") : value?.children ? renderedText(value.children) : "";
const text = () => renderedText(renderer.toJSON());
afterEach(async () => { if (renderer) await act(async () => renderer.unmount()); renderer = null; currentSession = session; balanceValue = "123456789012345678.12345678"; balanceDenied = false; globalThis.fetch = originalFetch; });
it("fiat page displays exact persisted decimals and only balance/catalog GETs", async () => {
  await mount(PreviewAssetsPage, { kind: "fiat" });
  expect(text()).toContain(balanceValue);
  expect(text()).toContain("USD");
  expect(calls.sort()).toEqual(["GET /api/v1/wallet/assets", "GET /api/v1/wallet/balances"]);
});
it("a real zero is shown while a denied read is never converted to zero", async () => {
  balanceValue = "0";
  await mount(PreviewAssetsPage, { kind: "fiat" });
  expect(text()).toContain("0 USD");
  await act(async () => renderer.unmount()); renderer = null;
  balanceDenied = true;
  await mount(PreviewAssetsPage, { kind: "fiat" });
  expect(text()).toContain("余额或资产类别读取失败");
  expect(text()).not.toContain("0 USD");
});
it("catalog classification does not invent a digital account or a zero", async () => {
  await mount(PreviewAssetsPage, { kind: "digital" });
  expect(text()).toContain("未返回数字资产账户");
  expect(text()).not.toContain(balanceValue);
});
it("wallet history expands real detail and filters with read-only wallet endpoints", async () => {
  await mount(PreviewHistoryPage);
  expect(text()).toContain("0.12345678");
  const buttons = renderer.root.findAllByType("button");
  const transactionButton = buttons.find((item: any) => item.findAllByType("p").some((p: any) => JSON.stringify(p.props.children).includes("0.12345678")));
  expect(transactionButton).toBeDefined();
  await act(async () => transactionButton.props.onClick());
  expect(text()).toContain("钱包交易详情");
  expect(text()).toContain("synthetic-tx-01");
  const depositFilter = renderer.root.findAllByType("button").find((item: any) => item.props.children === "充值");
  await act(async () => depositFilter.props.onClick());
  expect(text()).toContain("当前币种和筛选条件未返回交易记录");
  expect(text()).not.toContain("钱包交易详情");
  expect(calls.some((path) => path.includes("type=DEPOSIT"))).toBe(true);
  expect(calls.every((path) => /^GET \/api\/v1\/wallet\/(balances|transactions(?:\?|\/))/.test(path))).toBe(true);
});
it("unauthenticated surfaces issue no requests and do not imply authenticated data", async () => {
  currentSession = null;
  await mount(PreviewHistoryPage);
  expect(text()).toContain("请先登录后查看钱包交易");
  expect(calls).toEqual([]);
});
