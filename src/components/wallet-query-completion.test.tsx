import { afterEach, expect, it, mock } from "bun:test";
import type { ReactNode } from "react";
import { act, create, type ReactTestInstance, type ReactTestRenderer } from "react-test-renderer";
import type { BackendSession } from "../lib/backend-api";

// This isolated page fixture deliberately uses the deployed WALLET_ONLY policy.
process.env.VITE_FASTLINK_API_URL = "/api";
process.env.VITE_FASTLINK_ENVIRONMENT = "TEST";
process.env.VITE_FASTLINK_PRODUCT_MODE = "READ_ONLY_PREVIEW";
process.env.VITE_FASTLINK_PREVIEW_MODE = "READ_ONLY";
process.env.VITE_FASTLINK_PREVIEW_SCOPE = "WALLET_ONLY";
process.env.VITE_FASTLINK_CANDIDATE_ID = "FL-LAUNCH-B13-20261017";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;
let current: BackendSession | null = session();
let invalidations = 0;
function session(): BackendSession {
  return {
    actorId: "actor-A",
    tenantId: "tenant-A",
    customerId: "customer-A",
    environment: "TEST",
    expiresAt: "2099-01-01T00:00:00Z",
  };
}
mock.module("@tanstack/react-router", () => ({
  Link: ({ children, ...props }: { children: ReactNode }) => <a {...props}>{children}</a>,
  createFileRoute: () => (config: unknown) => config,
  useNavigate: () => () => {},
}));
mock.module("./MobileShell", () => ({
  MobileShell: ({ children }: { children: ReactNode }) => children,
  StatusBar: () => null,
}));
mock.module("../lib/backend-session", () => ({
  useBackendSession: () => ({
    session: current,
    invalidate: () => {
      invalidations++;
    },
    refresh: async () => {},
    disconnect: async () => {},
  }),
}));
mock.module("../lib/i18n", () => ({
  useLang: () => ({
    lang: "zh",
    setLang: () => {},
    t: (key: string) => (key === "profile.kycHint" ? "Tier 2 · 已认证" : key),
  }),
  LANG_OPTIONS: [{ code: "zh", native: "中文" }],
}));
const { PreviewAssetsPage, PreviewHistoryPage } = await import("./WalletPreviewViews");
const { ProfilePage } = await import("../routes/profile");
const originalFetch = globalThis.fetch;
let tree: ReactTestRenderer | null = null;
let calls: string[] = [];
let respond: (url: URL) => Response | Promise<Response>;
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
const json = (value: unknown, status = 200) => Response.json(value, { status });
const account = (assetCode: string, amount: string) => ({
  assetCode,
  availableBalance: amount,
  ledgerBalance: amount,
  pendingBalance: "0",
  updatedAt: "2026-10-25T00:00:00.000Z",
});
const row = (id: string, patch = {}) => ({
  id,
  type: "TRANSFER",
  status: "COMPLETED",
  assetCode: "USD",
  amount: "0.000000000000000001",
  direction: "OUTGOING",
  createdAt: "2026-10-25T00:00:00.000Z",
  updatedAt: "2026-10-25T00:00:00.000Z",
  ...patch,
});
const catalog = () =>
  json({
    environment: "TEST",
    items: [
      { assetCode: "BTC", assetClass: "DIGITAL" },
      { assetCode: "USD", assetClass: "FIAT" },
    ],
  });
const output = () => JSON.stringify(tree!.toJSON());
function nodeText(node: ReactTestInstance | string): string {
  return typeof node === "string" ? node : node.children.map(nodeText).join("");
}
const button = (text: string) =>
  tree!.root.findAllByType("button").find((node) => nodeText(node) === text)!;
async function click(text: string) {
  await act(async () => {
    button(text).props.onClick();
    await tick();
  });
  await act(async () => {
    await tick();
  });
}
async function mount(element: React.ReactElement) {
  globalThis.fetch = (async (input) => {
    const url = new URL(String(input), "https://wallet.invalid");
    calls.push(url.pathname + url.search);
    return respond(url);
  }) as typeof fetch;
  await act(async () => {
    tree = create(element);
    await tick();
    await tick();
  });
  await act(async () => {
    await tick();
    await tick();
  });
}
afterEach(async () => {
  if (tree) await act(async () => tree!.unmount());
  tree = null;
  globalThis.fetch = originalFetch;
  calls = [];
  current = session();
  invalidations = 0;
});

it("classifies multiple currencies using backend metadata and preserves exact decimal strings", async () => {
  respond = (url) =>
    url.pathname.endsWith("/assets")
      ? catalog()
      : json({
          items: [
            account("BTC", "0.000000000000000001"),
            account("USD", "9007199254740993.01"),
            account("ZZZ", "5"),
          ],
        });
  await mount(<PreviewAssetsPage kind="digital" />);
  expect(output()).toContain("0.000000000000000001");
  expect(output()).not.toContain("9007199254740993.01");
  expect(output()).toContain("未自行归类");
  await act(async () => {
    tree!.update(<PreviewAssetsPage kind="fiat" />);
    await tick();
  });
  expect(output()).toContain("9007199254740993.01");
  expect(calls.every((path) => /^\/api\/v1\/wallet\/(assets|balances)$/.test(path))).toBe(true);
});
it("retries failed initial balance and catalog reads instead of treating failure as zero", async () => {
  let failed = true;
  respond = (url) =>
    failed
      ? json({ message: "private provider info" }, 503)
      : url.pathname.endsWith("/assets")
        ? catalog()
        : json({ items: [account("USD", "0")] });
  await mount(<PreviewAssetsPage kind="fiat" />);
  expect(output()).toContain("不表示余额为零");
  expect(output()).not.toContain("private provider info");
  expect(button("刷新资产").props.disabled).toBe(false);
  failed = false;
  await click("刷新资产");
  expect(output()).toContain("账面 ");
  expect(output()).not.toContain("不表示余额为零");
  expect(calls.filter((path) => path.endsWith("/balances"))).toHaveLength(2);
});
it("ignores stale catalog/401 after an equal-valued replacement session", async () => {
  let release!: (value: Response) => void;
  let catalogs = 0;
  const stale = new Promise<Response>((resolve) => {
    release = resolve;
  });
  respond = (url) =>
    url.pathname.endsWith("/assets")
      ? ++catalogs === 1
        ? stale
        : catalog()
      : json({ items: [account("USD", "8")] });
  await mount(<PreviewAssetsPage kind="fiat" />);
  current = { ...current! };
  await act(async () => {
    tree!.update(<PreviewAssetsPage kind="fiat" />);
    await tick();
  });
  await act(async () => {
    release(json({ message: "old secret" }, 401));
    await tick();
  });
  expect(output()).toContain("账面 ");
  expect(invalidations).toBe(0);
  expect(output()).not.toContain("old secret");
});
it("retries failed account discovery and follows real transaction cursor without duplicating rows", async () => {
  let balanceReads = 0;
  respond = (url) => {
    if (url.pathname.endsWith("/balances"))
      return ++balanceReads === 1 ? json({}, 503) : json({ items: [account("USD", "10")] });
    if (url.searchParams.has("cursor")) return json({ items: [row("tx-2")], nextCursor: null });
    return json({ items: [row("tx-1")], nextCursor: "cGFnZTI.c2ln" });
  };
  await mount(<PreviewHistoryPage />);
  await click("重新读取账户");
  expect(button("加载更多")).toBeDefined();
  await click("加载更多");
  expect(calls.some((path) => path.includes("cursor=cGFnZTI.c2ln"))).toBe(true);
  expect(
    tree!.root.findAllByType("button").filter((node) => node.props.className?.includes("border-b")),
  ).toHaveLength(2);
  expect(button("加载更多")).toBeUndefined();
});
it("preserves the first page after pagination failure and supports explicit retry", async () => {
  let pageReads = 0;
  respond = (url) =>
    url.pathname.endsWith("/balances")
      ? json({ items: [account("USD", "10")] })
      : url.searchParams.has("cursor")
        ? ++pageReads === 1
          ? json({}, 503)
          : json({ items: [row("tx-2")], nextCursor: null })
        : json({ items: [row("tx-1")], nextCursor: "cGFnZTI.c2ln" });
  await mount(<PreviewHistoryPage />);
  await click("加载更多");
  expect(output()).toContain("保留已读取记录");
  expect(output()).toContain("0.000000000000000001");
  await click("加载更多");
  expect(output()).not.toContain("下一页读取失败");
});
it("binds status/type filters to requests and clears selected details when scope changes", async () => {
  respond = (url) =>
    url.pathname.endsWith("/balances")
      ? json({ items: [account("USD", "10")] })
      : url.pathname.endsWith("/tx-1")
        ? json(row("tx-1"))
        : json({
            items: [
              row("tx-1", {
                type: url.searchParams.get("type") ?? "TRANSFER",
                status: url.searchParams.get("status") ?? "COMPLETED",
              }),
            ],
            nextCursor: null,
          });
  await mount(<PreviewHistoryPage />);
  const entry = tree!.root
    .findAllByType("button")
    .find((node) => node.props.className?.includes("border-b"))!;
  await act(async () => {
    entry.props.onClick();
    await tick();
  });
  expect(output()).toContain("钱包交易详情");
  await click("退款");
  expect(output()).not.toContain("钱包交易详情");
  await act(async () => {
    tree!.root
      .findByProps({ id: "wallet-history-status" })
      .props.onChange({ target: { value: "FAILED" } });
    await tick();
  });
  expect(calls.some((path) => path.includes("type=REFUND") && path.includes("status=FAILED"))).toBe(
    true,
  );
  expect(calls.every((path) => path.startsWith("/api/v1/wallet/"))).toBe(true);
});
it("shows only session-backed profile data without issuing a fabricated profile request", async () => {
  respond = () => {
    throw Error("unexpected profile request");
  };
  await mount(<ProfilePage />);
  await click("当前账户资料（只读）");
  expect(output()).toContain("tenant-A");
  expect(output()).toContain("姓名、邮箱及个人资料编辑尚未接通");
  expect(calls).toHaveLength(0);
  current = null;
  await act(async () => {
    tree!.update(<ProfilePage />);
    await tick();
  });
  expect(output()).not.toContain("tenant-A");
  expect(output()).toContain("请先登录");
  expect(output()).not.toContain("Backend verified");
  expect(output()).not.toContain("Tier 2 · 已认证");
});

it("does not restore transaction rows from a previous equal-valued session", async () => {
  let release!: (value: Response) => void;
  let reads = 0;
  const stale = new Promise<Response>((resolve) => {
    release = resolve;
  });
  respond = (url) =>
    url.pathname.endsWith("/balances")
      ? json({ items: [account("USD", "10")] })
      : ++reads === 1
        ? stale
        : json({ items: [row("tx-new", { amount: "2" })], nextCursor: null });
  await mount(<PreviewHistoryPage />);
  current = { ...current! };
  await act(async () => {
    tree!.update(<PreviewHistoryPage />);
    await tick();
  });
  await act(async () => {
    await tick();
  });
  await act(async () => {
    release(json({ items: [row("tx-old", { amount: "99" })], nextCursor: null }));
    await tick();
  });
  const entries = tree!.root
    .findAllByType("button")
    .filter((node) => node.props.className?.includes("border-b"));
  expect(entries).toHaveLength(1);
  expect(nodeText(entries[0])).toContain("2 USD");
  expect(nodeText(entries[0])).not.toContain("99");
});
it("rejects duplicate pagination rows and retains only the verified first page", async () => {
  respond = (url) =>
    url.pathname.endsWith("/balances")
      ? json({ items: [account("USD", "10")] })
      : json({
          items: [row("tx-1")],
          nextCursor: url.searchParams.has("cursor") ? null : "cGFnZTI.c2ln",
        });
  await mount(<PreviewHistoryPage />);
  await click("加载更多");
  expect(output()).toContain("保留已读取记录");
  expect(
    tree!.root.findAllByType("button").filter((node) => node.props.className?.includes("border-b")),
  ).toHaveLength(1);
});
it("retries a failed detail read without changing transaction amount or scope", async () => {
  let details = 0;
  respond = (url) =>
    url.pathname.endsWith("/balances")
      ? json({ items: [account("USD", "10")] })
      : url.pathname.endsWith("/tx-1")
        ? ++details === 1
          ? json({}, 503)
          : json(row("tx-1"))
        : json({ items: [row("tx-1")], nextCursor: null });
  await mount(<PreviewHistoryPage />);
  const entry = tree!.root
    .findAllByType("button")
    .find((node) => node.props.className?.includes("border-b"))!;
  await act(async () => {
    entry.props.onClick();
    await tick();
  });
  expect(output()).toContain("详情读取失败");
  await click("重读详情");
  expect(output()).not.toContain("详情读取失败");
  expect(output()).toContain("交易编号");
  expect(details).toBe(2);
});
it("marks retained balances as stale after transient refresh failure", async () => {
  let reads = 0;
  respond = (url) =>
    url.pathname.endsWith("/assets")
      ? catalog()
      : ++reads === 1
        ? json({ items: [account("USD", "42")] })
        : json({}, 503);
  await mount(<PreviewAssetsPage kind="fiat" />);
  await click("刷新资产");
  expect(output()).toContain("仍显示上次成功读取的金额和时间");
  expect(output()).toContain("42");
  expect(output()).not.toContain("不表示余额为零");
});

for (const status of [401, 403]) {
  for (const action of ["refresh", "page"]) {
    it(`clears cached transaction rows on current ${status} during ${action}`, async () => {
      let reads = 0;
      respond = (url) =>
        url.pathname.endsWith("/balances")
          ? json({ items: [account("USD", "10")] })
          : ++reads === 1
            ? json({ items: [row("tx-1")], nextCursor: "cGFnZTI.c2ln" })
            : json({ message: "private access failure" }, status);
      await mount(<PreviewHistoryPage />);
      await click(action === "refresh" ? "刷新记录" : "加载更多");
      expect(
        tree!.root
          .findAllByType("button")
          .filter((node) => node.props.className?.includes("border-b")),
      ).toHaveLength(0);
      expect(button("加载更多")).toBeUndefined();
      expect(invalidations).toBe(status === 401 ? 1 : 0);
      expect(output()).not.toContain("private access failure");
    });
  }
}
it("invalidates a current asset catalog 401 without showing balances under an unknown category", async () => {
  respond = (url) =>
    url.pathname.endsWith("/assets") ? json({}, 401) : json({ items: [account("USD", "777")] });
  await mount(<PreviewAssetsPage kind="fiat" />);
  expect(invalidations).toBe(1);
  expect(output()).not.toContain("777");
  expect(output()).toContain("不表示余额为零");
});

it("closes transaction details and returns to the same list without another business request", async () => {
  respond = (url) =>
    url.pathname.endsWith("/balances")
      ? json({ items: [account("USD", "10")] })
      : url.pathname.endsWith("/tx-1")
        ? json(row("tx-1"))
        : json({ items: [row("tx-1")], nextCursor: null });
  await mount(<PreviewHistoryPage />);
  const entry = tree!.root
    .findAllByType("button")
    .find((node) => node.props.className?.includes("border-b"))!;
  await act(async () => {
    entry.props.onClick();
    await tick();
  });
  expect(output()).toContain("钱包交易详情");
  const before = calls.length;
  await click("关闭详情");
  expect(output()).not.toContain("钱包交易详情");
  expect(calls).toHaveLength(before);
  expect(
    tree!.root.findAllByType("button").filter((node) => node.props.className?.includes("border-b")),
  ).toHaveLength(1);
});
