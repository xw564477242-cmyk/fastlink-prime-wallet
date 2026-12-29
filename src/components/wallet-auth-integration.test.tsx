import { afterEach, expect, it } from "bun:test";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { backendRuntime } from "../lib/backend-api";
import { WalletAuthForm } from "./WalletAuthForm";
import { BackendSessionProvider, useBackendSession } from "../lib/backend-session";
import { clientRequestAllowed } from "../lib/launch-readonly-policy";
(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;
let tree: ReactTestRenderer | null = null;
const originalFetch = globalThis.fetch;
let verified: ReturnType<typeof useBackendSession>["session"] = null;
function Harness() {
  const { connect, session } = useBackendSession();
  verified = session;
  return (
    <WalletAuthForm
      loginAllowed={clientRequestAllowed("/v1/auth/login", "POST")}
      registrationAllowed={clientRequestAllowed("/v1/auth/register", "POST")}
      authenticate={connect}
      onAuthenticated={() => {}}
    />
  );
}
afterEach(async () => {
  if (tree) await act(async () => tree!.unmount());
  tree = null;
  globalThis.fetch = originalFetch;
  verified = null;
});
it("registers through existing provider and SDK, establishes verified session, and sends no funds requests", async () => {
  const calls: { path: string; method: string; body: unknown; credentials: unknown }[] = [];
  globalThis.fetch = (async (input, init) => {
    const path = String(input);
    calls.push({
      path,
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) : null,
      credentials: init?.credentials,
    });
    if (path === "/api/v1/session") return Response.json({}, { status: 401 });
    if (path === "/api/v1/auth/register")
      return Response.json({
        actorId: "actor-A",
        customerId: "customer-A",
        tenantId: "tenant-A",
        environment: backendRuntime.environment,
        expiresAt: "2099-01-01T00:00:00Z",
      });
    throw Error("Unexpected request");
  }) as typeof fetch;
  await act(async () => {
    tree = create(
      <BackendSessionProvider>
        <Harness />
      </BackendSessionProvider>,
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  const findButton = (text: string) =>
    tree!.root.findAllByType("button").find((node) => node.children.includes(text))!;
  await act(async () => findButton("注册").props.onClick());
  for (const [name, value] of Object.entries({
    tenantId: "tenant-A",
    email: "User@example.invalid",
    password: "test-only-password",
    confirmation: "test-only-password",
  }))
    await act(async () => tree!.root.findByProps({ name }).props.onChange({ target: { value } }));
  await act(async () => {
    tree!.root.findByType("form").props.onSubmit({ preventDefault() {} });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  expect(calls.map((call) => call.path)).toEqual(["/api/v1/session", "/api/v1/auth/register"]);
  expect(calls[1]).toMatchObject({
    method: "POST",
    credentials: "include",
    body: { tenantId: "tenant-A", email: "user@example.invalid", password: "test-only-password" },
  });
  expect(verified).toMatchObject({
    tenantId: "tenant-A",
    customerId: "customer-A",
    environment: backendRuntime.environment,
  });
});
