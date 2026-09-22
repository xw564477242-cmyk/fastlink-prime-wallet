import { afterEach, beforeAll, describe, expect, it, mock } from "bun:test";
import { createElement, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const originalFetch = globalThis.fetch;
let renderer: ReactTestRenderer | null = null;
let HomePage: () => ReactElement;
let CardsPage: () => ReactElement;
let CardAccountsPage: () => ReactElement;
let HistoryPage: () => ReactElement;
let DepositPage: () => ReactElement;
let WithdrawPage: () => ReactElement;
let walletRefreshes = 0;
const requests: string[] = [];
const expectedEnvironment = process.env.VITE_FASTLINK_ENVIRONMENT === "TEST" ? "TEST" : "SANDBOX";

beforeAll(async () => {
  mock.module("@tanstack/react-router", () => ({
    createFileRoute: () => (configuration: object) => configuration,
    Link: ({ children, ...props }: { children?: unknown }) =>
      createElement("a", props, children as ReactElement),
    useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
      select({ location: { pathname: "/" } }),
  }));
  mock.module("@/lib/i18n", () => ({
    useLang: () => ({ t: (key: string) => key }),
  }));
  mock.module("@/lib/backend-session", () => ({
    useBackendSession: () => ({
      session: {
        actorId: "sandbox-actor",
        tenantId: "sandbox-tenant",
        customerId: "sandbox-customer",
        environment: expectedEnvironment,
        expiresAt: "2099-01-01T00:00:00Z",
      },
      invalidate: () => {},
    }),
  }));
  mock.module("@/hooks/use-home-wallet-balances", () => ({
    useHomeWalletBalances: () => ({
      accounts: [],
      loading: false,
      error: null,
      refreshError: null,
      refreshing: false,
      canRefresh: true,
      refresh: () => {
        walletRefreshes += 1;
      },
    }),
  }));
  ({ HomePage } = await import("./index"));
  ({ CardsPage } = await import("./cards"));
  ({ CardAccountsPage } = await import("./assets.cards"));
  ({ HistoryPage } = await import("./history"));
  ({ DepositPage } = await import("./deposit"));
  ({ WithdrawPage } = await import("./withdraw"));
});

describe("deposit mapping and disabled withdrawal boundaries", () => {
  it("deposit does not request funds or cards on mount", async () => {
    await mount(DepositPage);
    const view = JSON.stringify(renderer?.toJSON());
    expect(view).toContain(expectedEnvironment);
    expect(view).toContain("充值须知");
    expect(requests).toEqual([]);
  });

  it("withdrawal remains disabled and cannot request an order", async () => {
    await mount(WithdrawPage);
    expect(JSON.stringify(renderer?.toJSON())).toContain("暂不可用");
    expect(requests).toEqual([]);
    const buttons = renderer?.root.findAllByType("button") ?? [];
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.props.disabled).toBe(true);
  });
});

afterEach(async () => {
  if (renderer) {
    await act(async () => renderer?.unmount());
    renderer = null;
  }
  globalThis.fetch = originalFetch;
  requests.length = 0;
  walletRefreshes = 0;
});

async function mount(Page: () => ReactElement) {
  globalThis.fetch = (async (input: string | URL | Request) => {
    requests.push(String(input));
    throw new Error("Mounted card isolation page attempted a request");
  }) as unknown as typeof globalThis.fetch;
  await act(async () => {
    renderer = create(createElement(Page));
  });
}

describe("Card request isolation", () => {
  it.each([
    ["card center", () => CardsPage],
    ["card accounts", () => CardAccountsPage],
    ["card history", () => HistoryPage],
  ])("%s renders a clear placeholder without a card request", async (_name, getPage) => {
    await mount(getPage());
    expect(JSON.stringify(renderer?.toJSON())).toContain("暂未接入");
    expect(requests).toEqual([]);
    expect(renderer?.root.findAllByType("button")).toHaveLength(0);
  });

  it("home mount, refresh and clicks do not request Cards", async () => {
    await mount(HomePage);
    expect(JSON.stringify(renderer?.toJSON())).toContain("暂未接入");
    expect(requests).toEqual([]);
    const links = renderer?.root.findAllByType("a").map((link) => link.props.to) ?? [];
    expect(links).not.toContain("/convert");
    expect(links).not.toContain("/transfer");
    expect(renderer?.root.findAll((node) => node.props["aria-disabled"] === "true")).toHaveLength(
      2,
    );
    for (const button of renderer?.root.findAllByType("button") ?? []) {
      await act(async () => {
        button.props.onClick?.();
      });
    }
    expect(walletRefreshes).toBe(1);
    expect(requests).toEqual([]);
  });
});
