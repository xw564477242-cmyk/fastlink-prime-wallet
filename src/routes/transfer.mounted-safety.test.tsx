import { afterEach, beforeAll, describe, expect, it, mock } from "bun:test";
import { createElement, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { backendApi, BackendApiError } from "@/lib/backend-api";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const originalFetch = globalThis.fetch;
let renderer: ReactTestRenderer | null = null;
let InternalWalletTransferPage: () => ReactElement;
const requests: string[] = [];

beforeAll(async () => {
  mock.module("@tanstack/react-router", () => ({
    createFileRoute: () => (configuration: object) => configuration,
    Link: ({ children, ...props }: { children?: unknown }) =>
      createElement("a", props, children as ReactElement),
    useNavigate: () => () => {},
    useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
      select({ location: { pathname: "/transfer" } }),
  }));
  ({ InternalWalletTransferPage } = await import("./transfer"));
});

afterEach(async () => {
  if (renderer) {
    await act(async () => renderer?.unmount());
    renderer = null;
  }
  globalThis.fetch = originalFetch;
  requests.length = 0;
});

function blockNetwork() {
  globalThis.fetch = (async (input: string | URL | Request) => {
    requests.push(String(input));
    throw new Error("Disabled transfer attempted a request");
  }) as unknown as typeof globalThis.fetch;
}

describe("disabled internal transfer entry", () => {
  it("renders an unavailable placeholder without any request or action", async () => {
    blockNetwork();
    await act(async () => {
      renderer = create(createElement(InternalWalletTransferPage));
    });

    expect(JSON.stringify(renderer?.toJSON())).toContain("暂不可用");
    expect(renderer?.root.findAllByType("button")).toHaveLength(0);
    expect(requests).toEqual([]);
  });

  it("rejects a direct frontend transfer API call before fetch", async () => {
    blockNetwork();
    let error: unknown;
    try {
      await backendApi.createWalletTransfer(
        {} as never,
        {} as never,
        {} as never,
        "disabled-transfer-attempt",
      );
    } catch (reason) {
      error = reason;
    }

    expect(error).toBeInstanceOf(BackendApiError);
    expect(error).toMatchObject({ status: 0, traceId: "frontend-disabled" });
    expect(requests).toEqual([]);
  });
});
