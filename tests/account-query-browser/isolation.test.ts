import { expect, it } from "bun:test";
import { createMockTransport } from "./mock-network";
it("refuses nonlocal origins, local proxy paths and unimplemented financial endpoints without a native fallback", async () => {
  const mock = createMockTransport("http://127.0.0.1:4180");
  for (const target of [
    "https://example.invalid/api/v1/session",
    "http://localhost:4180/api/v1/session",
    "http://127.0.0.1:9999/api/v1/session",
    "//remote.invalid/api/v1/session",
    "/proxy",
    "/api/v1/wallet/transfers",
  ]) {
    await expect(mock.fetch(target)).rejects.toThrow(/BLOCKED/);
  }
  expect(mock.entries).toHaveLength(6);
  expect(mock.entries.every((entry) => entry.result.startsWith("BLOCKED"))).toBe(true);
  const session = await mock.fetch("/api/v1/session");
  expect(session.status).toBe(401);
});
it("rejects a nonloopback fixture origin before any server starts", () => {
  expect(() => createMockTransport("https://wallet.invalid")).toThrow("LOOPBACK_ORIGIN_REQUIRED");
});

it("configures loopback only, no env files or backend proxy, and CSP refuses native network transports", async () => {
  const { default: config, offlineCsp } = await import("./vite.config");
  expect(config.envDir).toBe(false);
  expect(config.envPrefix).toBe("OFFLINE_FIXTURE_");
  expect(config.server?.host).toBe("127.0.0.1");
  expect(config.server?.proxy).toBeUndefined();
  expect(offlineCsp).toContain("connect-src 'none'");
  expect(offlineCsp).toContain("form-action 'none'");
});

it("provides explicit in-memory zero, empty, error and delayed-auth states without a real backend", async () => {
  const mock = createMockTransport("http://127.0.0.1:4180");
  await mock.fetch("/api/v1/auth/login", { method: "POST" });
  mock.setScenario("balance-zero");
  expect(
    (await (await mock.fetch("/api/v1/wallet/balances")).json()).items[0].availableBalance,
  ).toBe("0");
  mock.setScenario("balance-empty");
  expect((await (await mock.fetch("/api/v1/wallet/balances")).json()).items).toHaveLength(0);
  mock.setScenario("history-empty");
  expect(
    (await (await mock.fetch("/api/v1/wallet/transactions?assetCode=USD")).json()).items,
  ).toHaveLength(0);
  mock.setScenario("denied");
  expect((await mock.fetch("/api/v1/wallet/transactions?assetCode=USD")).status).toBe(403);
  mock.setScenario("auth-delay");
  await expect(mock.fetch("/api/v1/auth/register", { method: "POST" })).rejects.toThrow(/BLOCKED/);
  const pending = mock.fetch("/api/v1/auth/login", { method: "POST" });
  expect(mock.pending).toBe(1);
  mock.release();
  expect((await pending).status).toBe(200);
});
