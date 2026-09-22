import { afterEach, beforeAll, describe, expect, it, mock } from "bun:test";
import { createElement, type ReactElement } from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

let renderer: ReactTestRenderer | null = null;
let AuthPage: () => ReactElement;
const connectCalls: unknown[][] = [];

beforeAll(async () => {
  mock.module("@tanstack/react-router", () => ({
    createFileRoute: () => (configuration: object) => configuration,
    Link: ({ children, ...props }: { children?: unknown }) =>
      createElement("a", props, children as ReactElement),
    useNavigate: () => () => {},
    useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
      select({ location: { pathname: "/auth" } }),
  }));
  mock.module("@/lib/i18n", () => ({ useLang: () => ({ t: (key: string) => key }) }));
  mock.module("@/lib/backend-session", () => ({
    useBackendSession: () => ({
      session: null,
      connect: async (...args: unknown[]) => {
        connectCalls.push(args);
        throw new Error("simulated login rejection");
      },
    }),
  }));
  ({ AuthPage } = await import("./auth"));
});

afterEach(async () => {
  if (renderer) {
    await act(async () => renderer?.unmount());
    renderer = null;
  }
  connectCalls.length = 0;
});

describe("login-only authentication page", () => {
  it("does not expose registration and only requests login mode", async () => {
    await act(async () => {
      renderer = create(createElement(AuthPage));
    });

    const initialView = JSON.stringify(renderer?.toJSON());
    expect(initialView).not.toContain("Register");
    expect(initialView).not.toContain("Create your FastLink account");

    const inputs = renderer?.root.findAllByType("input") ?? [];
    await act(async () => {
      inputs[0]?.props.onChange({ target: { value: "tenant-01" } });
      inputs[1]?.props.onChange({ target: { value: "USER@EXAMPLE.COM" } });
      inputs[2]?.props.onChange({ target: { value: "safe-test-password" } });
    });
    const submit = renderer?.root.findAllByType("button")[0];
    await act(async () => {
      await submit?.props.onClick();
    });

    expect(connectCalls).toHaveLength(1);
    expect(connectCalls[0]?.[0]).toEqual({
      tenantId: "tenant-01",
      email: "user@example.com",
      password: "safe-test-password",
    });
    expect(connectCalls[0]?.[1]).toBe("login");
  });
});
