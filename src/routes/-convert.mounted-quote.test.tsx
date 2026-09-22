import { afterEach, beforeAll, describe, expect, it, mock } from "bun:test";
import { createElement, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

const originalFetch = globalThis.fetch;
let renderer: ReactTestRenderer | null = null;
let ConvertPage: () => ReactElement;
const requests: string[] = [];

beforeAll(async () => {
  mock.module("@tanstack/react-router", () => ({
    createFileRoute: () => (configuration: object) => configuration,
    Link: ({ children, ...props }: { children?: unknown }) =>
      createElement("a", props, children as ReactElement),
    useNavigate: () => () => {},
    useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
      select({ location: { pathname: "/convert" } }),
  }));
  ({ ConvertPage } = await import("./convert"));
});

afterEach(async () => {
  if (renderer) {
    await act(async () => renderer?.unmount());
    renderer = null;
  }
  globalThis.fetch = originalFetch;
  requests.length = 0;
});

describe("disabled FX entry", () => {
  it("renders an unavailable placeholder without requesting a quote", async () => {
    globalThis.fetch = (async (input: string | URL | Request) => {
      requests.push(String(input));
      throw new Error("Disabled FX page attempted a request");
    }) as unknown as typeof globalThis.fetch;

    await act(async () => {
      renderer = create(createElement(ConvertPage));
    });

    expect(JSON.stringify(renderer?.toJSON())).toContain("暂不可用");
    expect(renderer?.root.findAllByType("button")).toHaveLength(0);
    expect(requests).toEqual([]);
  });
});
