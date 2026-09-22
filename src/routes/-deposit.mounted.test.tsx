import { afterAll, afterEach, beforeAll, describe, expect, it, mock } from "bun:test";
import { createElement, type ReactElement, type ReactNode } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { type BackendSession } from "@/lib/backend-api";
import {
  beginCregisDepositAttempt,
  cregisDepositAttemptScope,
  markCregisDepositAttemptCreated,
} from "@/lib/cregis-deposit-attempt";
import {
  CREGIS_DEPOSIT_NETWORK_ID,
  type CregisCreatedDeposit,
} from "@/lib/cregis-deposit-contract";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;
const originalFetch = globalThis.fetch;
const originalCreateFlag = process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED;
const originalLocalStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");

class MemoryStorage implements Storage {
  readonly values = new Map<string, string>();
  failRead = false;
  failWrite = false;
  get length() {
    return this.values.size;
  }
  clear() {
    this.values.clear();
  }
  getItem(key: string) {
    if (this.failRead) throw new Error("synthetic read failure");
    return this.values.get(key) ?? null;
  }
  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string) {
    if (this.failWrite) throw new Error("synthetic remove failure");
    this.values.delete(key);
  }
  setItem(key: string, value: string) {
    if (this.failWrite) throw new Error("synthetic write failure");
    this.values.set(key, value);
  }
}

const storage = new MemoryStorage();
const baseSession: BackendSession = {
  actorId: "sandbox-actor",
  tenantId: "sandbox-tenant",
  customerId: "sandbox-customer",
  environment: "SANDBOX",
  expiresAt: "2099-01-01T00:00:00Z",
};
const wire: CregisCreatedDeposit = {
  localOrderId: "order_1234",
  externalProviderOrderId: "provider_123",
  providerType: "CREGIS",
  direction: "DEPOSIT",
  assetType: "CRYPTO",
  assetCode: "USDT",
  networkId: CREGIS_DEPOSIT_NETWORK_ID,
  amount: "0.10",
  status: "PENDING",
  createdAt: "2026-09-18T00:00:00Z",
  updatedAt: "2026-09-18T00:00:00Z",
  checkoutUrl: "https://checkout.example/order",
  paymentAddress: "sandbox-address",
};
let session: BackendSession | null = baseSession;
let invalidations = 0;
let page: () => ReactElement;
let renderer: ReactTestRenderer | null = null;
const paths: string[] = [];

beforeAll(async () => {
  process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED = "true";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: storage,
  });
  mock.module("@tanstack/react-router", () => ({
    createFileRoute: () => (options: object) => options,
    Link: ({ children, ...props }: { children?: ReactNode }) => createElement("a", props, children),
    useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
      select({ location: { pathname: "/deposit" } }),
  }));
  mock.module("@/lib/i18n", () => ({ useLang: () => ({ t: (key: string) => key }) }));
  mock.module("@/lib/backend-session", () => ({
    useBackendSession: () => ({
      checking: false,
      session,
      invalidate: () => {
        invalidations++;
        session = null;
      },
    }),
  }));
  // Radix's browser portal is represented locally; this test checks the page
  // state and request boundary rather than the Dialog library's own focus UI.
  mock.module("@/components/ui/dialog", () => ({
    Dialog: ({ open, children }: { open: boolean; children: ReactNode }) =>
      open ? createElement("div", { "data-review": true }, children) : null,
    DialogContent: ({ children }: { children: ReactNode }) => createElement("div", null, children),
    DialogHeader: ({ children }: { children: ReactNode }) => createElement("div", null, children),
    DialogTitle: ({ children }: { children: ReactNode }) => createElement("h2", null, children),
    DialogDescription: ({ children }: { children: ReactNode }) =>
      createElement("p", null, children),
  }));
  ({ DepositPage: page } = await import("./deposit"));
});

afterAll(() => {
  if (originalCreateFlag === undefined) {
    delete process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED;
  } else {
    process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED = originalCreateFlag;
  }
  if (originalLocalStorage) {
    Object.defineProperty(globalThis, "localStorage", originalLocalStorage);
  } else {
    delete (globalThis as { localStorage?: Storage }).localStorage;
  }
});

afterEach(async () => {
  if (renderer) await act(async () => renderer?.unmount());
  renderer = null;
  session = baseSession;
  invalidations = 0;
  paths.length = 0;
  storage.failRead = false;
  storage.failWrite = false;
  storage.clear();
  process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED = "true";
  globalThis.fetch = originalFetch;
});

function text() {
  return JSON.stringify(renderer?.toJSON());
}
function button(label: string) {
  const found = renderer?.root
    .findAllByType("button")
    .find((entry) => entry.children.join("").includes(label));
  if (!found) throw new Error(`Missing button: ${label}`);
  return found;
}
async function mount() {
  await act(async () => {
    renderer = create(createElement(page));
  });
}
async function fill() {
  const inputs = renderer?.root.findAllByType("input") ?? [];
  await act(async () => {
    inputs[1]?.props.onChange({ target: { value: "0.10" } });
  });
}
async function review() {
  await fill();
  await act(async () => {
    button("确认充值").props.onClick();
  });
}

function persistCreatedOrder() {
  const scope = cregisDepositAttemptScope(baseSession);
  const started = beginCregisDepositAttempt(
    storage,
    scope,
    {
      assetCode: "USDT",
      networkId: CREGIS_DEPOSIT_NETWORK_ID,
      amount: "0.10",
    },
    "persisted-idempotency-key",
  );
  markCregisDepositAttemptCreated(storage, started, wire);
}

describe("SANDBOX deposit page (mocked HTTP, no real funds requests)", () => {
  it("mounts without an API request and submits once, then queries by exact order ID", async () => {
    let resolve!: (value: Response) => void;
    const pending = new Promise<Response>((done) => {
      resolve = done;
    });
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      if (paths.length === 1) return pending;
      return new Response(JSON.stringify({ ...wire, status: "CONFIRMED" }), { status: 200 });
    }) as typeof fetch;
    await mount();
    expect(paths).toEqual([]);
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
      button("创建订单").props.onClick();
    });
    expect(paths).toEqual(["/api/v2/wallet/third-party/deposits"]);
    await act(async () => {
      resolve(new Response(JSON.stringify(wire), { status: 201 }));
      await pending;
    });
    expect(text()).toContain("处理中，尚未确认到账");
    expect(text()).toContain("sandbox-address");
    await act(async () => {
      button("刷新订单状态").props.onClick();
    });
    expect(paths[1]).toBe("/api/v2/wallet/third-party/orders/order_1234");
    expect(text()).toContain("支付状态已确认，等待钱包入账确认");
    expect(text()).not.toContain("sandbox-address");
  });

  it("403 remains a permission error without invalidating the session", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify({ code: "DENIED" }), { status: 403 });
    }) as typeof fetch;
    await mount();
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
    });
    expect(text()).toContain("无权执行此操作");
    expect(invalidations).toBe(0);
  });

  it("blocks duplicate submission after a network failure with an unknown result", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      throw new TypeError("synthetic network disconnect");
    }) as unknown as typeof fetch;
    await mount();
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
    });
    expect(text()).toContain("请求结果未确认");
    expect(button("确认充值").props.disabled).toBe(true);
    expect(paths).toHaveLength(1);
  });

  it("restores an unknown result after remount without creating again", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      throw new TypeError("synthetic response loss");
    }) as unknown as typeof fetch;
    await mount();
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
    });
    expect(paths).toHaveLength(1);
    await act(async () => renderer?.unmount());
    renderer = null;
    await mount();
    expect(text()).toContain("结果待确认");
    expect(button("确认充值").props.disabled).toBe(true);
    await act(async () => button("确认充值").props.onClick());
    expect(paths).toHaveLength(1);
  });

  it("restores an unknown result after the same identity logs in again", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      throw new TypeError("synthetic response loss");
    }) as unknown as typeof fetch;
    await mount();
    await review();
    await act(async () => button("创建订单").props.onClick());
    expect(paths).toHaveLength(1);
    session = null;
    await act(async () => renderer?.update(createElement(page)));
    session = { ...baseSession, expiresAt: "2099-02-01T00:00:00Z" };
    await act(async () => renderer?.update(createElement(page)));
    expect(text()).toContain("结果待确认");
    expect(button("确认充值").props.disabled).toBe(true);
    expect(paths).toHaveLength(1);
  });

  it("keeps a pending request blocked after leaving and returning", async () => {
    globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
      paths.push(String(input));
      return await new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener(
          "abort",
          () => reject(new DOMException("synthetic abort", "AbortError")),
          { once: true },
        );
      });
    }) as typeof fetch;
    await mount();
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
    });
    expect(paths).toHaveLength(1);
    await act(async () => renderer?.unmount());
    renderer = null;
    await mount();
    expect(text()).toContain("结果待确认");
    expect(button("确认充值").props.disabled).toBe(true);
    expect(paths).toHaveLength(1);
  });

  it("checks the create gate in both review and submit paths", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify(wire), { status: 201 });
    }) as typeof fetch;
    process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED = "false";
    await mount();
    await fill();
    await act(async () => button("确认充值").props.onClick());
    expect(paths).toHaveLength(0);
    expect(text()).toContain("充值订单创建暂不可用");

    process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED = "true";
    await act(async () => renderer?.update(createElement(page)));
    await review();
    process.env.VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED = "false";
    await act(async () => button("创建订单").props.onClick());
    expect(paths).toHaveLength(0);
  });

  it("blocks the POST when persistence fails", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify(wire), { status: 201 });
    }) as typeof fetch;
    await mount();
    await review();
    storage.failWrite = true;
    await act(async () => button("创建订单").props.onClick());
    expect(paths).toHaveLength(0);
    expect(text()).toContain("已阻止创建订单");
  });

  it("blocks a new POST when persisted attempt data is corrupt", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify(wire), { status: 201 });
    }) as typeof fetch;
    await mount();
    await review();
    await act(async () => button("创建订单").props.onClick());
    expect(paths).toHaveLength(1);
    const key = [...storage.values.keys()][0];
    if (!key) throw new Error("Expected a persisted deposit attempt");
    storage.values.set(key, "{corrupt-json");
    await act(async () => renderer?.unmount());
    renderer = null;
    paths.length = 0;
    await mount();
    expect(text()).toContain("信息损坏");
    await act(async () => button("确认充值").props.onClick());
    expect(paths).toHaveLength(0);
  });

  it("hides cached payment details until a matching active order is queried", async () => {
    persistCreatedOrder();
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(
        JSON.stringify({ ...wire, checkoutUrl: undefined, paymentAddress: undefined }),
        {
          status: 200,
        },
      );
    }) as typeof fetch;
    await mount();
    expect(paths).toEqual([]);
    expect(text()).toContain("状态待核验");
    expect(text()).not.toContain("sandbox-address");
    expect(text()).not.toContain("https://checkout.example/order");
    await act(async () => button("刷新订单状态").props.onClick());
    expect(paths).toEqual(["/api/v2/wallet/third-party/orders/order_1234"]);
    expect(text()).toContain("sandbox-address");
    expect(text()).toContain("https://checkout.example/order");
  });

  it("keeps cached payment details hidden when the queried order is terminal", async () => {
    persistCreatedOrder();
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify({ ...wire, status: "FAILED" }), { status: 200 });
    }) as typeof fetch;
    await mount();
    await act(async () => button("刷新订单状态").props.onClick());
    expect(paths).toEqual(["/api/v2/wallet/third-party/orders/order_1234"]);
    expect(text()).toContain("订单已过期或失败");
    expect(text()).not.toContain("sandbox-address");
    expect(text()).not.toContain("https://checkout.example/order");
  });

  it.each([401, 403])("keeps cached payment details hidden after query HTTP %s", async (status) => {
    persistCreatedOrder();
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify({ code: "SYNTHETIC_QUERY_FAILURE" }), { status });
    }) as typeof fetch;
    await mount();
    await act(async () => button("刷新订单状态").props.onClick());
    expect(paths).toEqual(["/api/v2/wallet/third-party/orders/order_1234"]);
    expect(text()).not.toContain("sandbox-address");
    expect(text()).not.toContain("https://checkout.example/order");
  });

  it("ignores a cached-order query response from an old session", async () => {
    persistCreatedOrder();
    let resolve!: (value: Response) => void;
    const pending = new Promise<Response>((done) => {
      resolve = done;
    });
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return pending;
    }) as typeof fetch;
    await mount();
    await act(async () => button("刷新订单状态").props.onClick());
    session = { ...baseSession, actorId: "another-actor" };
    await act(async () => renderer?.update(createElement(page)));
    await act(async () => {
      resolve(new Response(JSON.stringify(wire), { status: 200 }));
      await pending;
    });
    expect(paths).toEqual(["/api/v2/wallet/third-party/orders/order_1234"]);
    expect(text()).not.toContain("sandbox-address");
    expect(text()).not.toContain("https://checkout.example/order");
  });

  it("requires a new GET verification after every remount", async () => {
    persistCreatedOrder();
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify(wire), { status: 200 });
    }) as typeof fetch;
    await mount();
    await act(async () => button("刷新订单状态").props.onClick());
    expect(text()).toContain("sandbox-address");
    await act(async () => renderer?.unmount());
    renderer = null;
    await mount();
    expect(text()).toContain("状态待核验");
    expect(text()).not.toContain("sandbox-address");
    expect(paths).toEqual(["/api/v2/wallet/third-party/orders/order_1234"]);
  });

  it("does not treat provider 503 as proof that no order was created", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify({ code: "PROVIDER_BLOCKED" }), { status: 503 });
    }) as typeof fetch;
    await mount();
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
    });
    expect(text()).toContain("结果未确认");
    expect(button("确认充值").props.disabled).toBe(true);
    expect(paths).toHaveLength(1);
  });

  it("hands 401 to the existing session invalidator", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return new Response(JSON.stringify({ code: "UNAUTHORIZED" }), { status: 401 });
    }) as typeof fetch;
    await mount();
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
    });
    expect(invalidations).toBe(1);
    await act(async () => {
      renderer?.update(createElement(page));
    });
    expect(text()).toContain("请先验证 SANDBOX 会话");
    expect(text()).not.toContain("order_1234");
  });

  it("ignores a late response from an old session and sends no card requests", async () => {
    let resolve!: (value: Response) => void;
    const pending = new Promise<Response>((done) => {
      resolve = done;
    });
    globalThis.fetch = (async (input: string | URL | Request) => {
      paths.push(String(input));
      return pending;
    }) as typeof fetch;
    await mount();
    await review();
    await act(async () => {
      button("创建订单").props.onClick();
    });
    session = { ...baseSession, actorId: "another-actor" };
    await act(async () => {
      renderer?.update(createElement(page));
    });
    await act(async () => {
      resolve(new Response(JSON.stringify(wire), { status: 201 }));
      await pending;
    });
    expect(text()).not.toContain("order_1234");
    expect(paths).toEqual(["/api/v2/wallet/third-party/deposits"]);
  });
});
