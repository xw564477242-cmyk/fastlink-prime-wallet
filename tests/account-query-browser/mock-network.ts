// Test-only transport. Never delegates to native fetch or a local backend proxy.
export type Scenario =
  | "normal"
  | "auth-error"
  | "refresh-error"
  | "catalog-error"
  | "balance-zero"
  | "detail-error"
  | "balance-timeout"
  | "session-expired"
  | "balance-error"
  | "balance-empty"
  | "history-error"
  | "history-empty"
  | "page-error"
  | "auth-delay"
  | "history-delay"
  | "denied"
  | "logout-error";
export type Entry = { method: string; path: string; result: string };
const stamp = "2026-10-30T00:00:00.000Z";
const sessionFor = (name: string) => ({
  actorId: `mock-user-${name}`,
  customerId: `mock-customer-${name}`,
  tenantId: "mock-workspace",
  environment: "TEST",
  expiresAt: "2099-01-01T00:00:00.000Z",
});
const account = (assetCode: string, availableBalance: string) => ({
  assetCode,
  availableBalance,
  ledgerBalance: availableBalance,
  pendingBalance: "0",
  updatedAt: stamp,
});
const row = (name: string, assetCode = "USD", patch = {}) => ({
  id: `mock-tx-${name}`,
  type: "TRANSFER",
  status: "COMPLETED",
  assetCode,
  amount: "0.000000000000000001",
  direction: "OUTGOING",
  createdAt: stamp,
  updatedAt: stamp,
  ...patch,
});
export function createMockTransport(origin: string) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw Error("LOOPBACK_ORIGIN_REQUIRED");
  let actor = "A";
  let signedIn = false;
  let scenario: Scenario = "normal";
  let failPageOnce = true;
  const entries: Entry[] = [];
  const pending: Array<() => void> = [];
  const listeners = new Set<() => void>();
  let version = 0;
  const changed = () => {
    version++;
    listeners.forEach((listener) => listener());
  };
  const result = (value: unknown, status = 200) =>
    Response.json(value, { status, headers: { "x-trace-id": "offline-mock-trace" } });
  const transport = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const raw = input instanceof Request ? input.url : String(input);
    const method = (
      init?.method ?? (input instanceof Request ? input.method : "GET")
    ).toUpperCase();
    const url = new URL(raw, origin);
    const entry = {
      method,
      path: url.origin === origin ? url.pathname + url.search : "NONLOCAL_REQUEST",
      result: "PENDING",
    };
    entries.push(entry);
    changed();
    const deny = (reason: string): never => {
      entry.result = reason;
      changed();
      throw new TypeError(reason);
    };
    if (url.origin !== origin || url.username || url.password) deny("BLOCKED_NONLOCAL");
    if (!url.pathname.startsWith("/api/v1/")) deny("BLOCKED_NOT_MOCK_API");
    const path = url.pathname.slice("/api/v1".length);
    const respond = (value: unknown, status = 200) => {
      entry.result = `MOCK_${status}`;
      changed();
      return result(value, status);
    };
    if (path === "/session" && method === "GET")
      return scenario === "session-expired"
        ? respond({ ...sessionFor(actor), expiresAt: "2000-01-01T00:00:00Z" })
        : signedIn
          ? respond(sessionFor(actor))
          : respond({}, 401);
    if (path === "/auth/login" && method === "POST") {
      // Deliberately do not store, echo or log request bodies/passwords.
      if (scenario === "auth-error") return respond({}, 401);
      const complete = () => {
        signedIn = true;
        return respond(sessionFor(actor));
      };
      if (scenario === "auth-delay")
        return new Promise((resolve) => pending.push(() => resolve(complete())));
      return complete();
    }
    if (path === "/auth/refresh" && method === "POST") {
      if (scenario === "session-expired")
        return respond({ ...sessionFor(actor), expiresAt: "2000-01-01T00:00:00Z" });
      if (scenario === "refresh-error") return respond({}, 503);
      return signedIn ? respond(sessionFor(actor)) : respond({}, 401);
    }
    if (path === "/auth/logout" && method === "POST") {
      if (scenario === "logout-error") return respond({}, 503);
      signedIn = false;
      return respond({}, 200);
    }
    if (
      method !== "GET" ||
      !(
        /^\/wallet\/(assets|balances|transactions)$/.test(path) ||
        /^\/wallet\/transactions\/mock-tx-[AB]-[12]$/.test(path)
      )
    )
      deny("BLOCKED_UNIMPLEMENTED_MOCK_ENDPOINT");
    if (!signedIn) return respond({}, 401);
    if (path === "/wallet/assets" && method === "GET") {
      if (scenario === "catalog-error") return respond({}, 503);
      return respond({
        environment: "TEST",
        items: [
          { assetCode: "BTC", assetClass: "DIGITAL" },
          { assetCode: "USD", assetClass: "FIAT" },
        ],
      });
    }
    if (path === "/wallet/balances" && method === "GET") {
      if (scenario === "balance-error") return respond({}, 503);
      if (scenario === "balance-timeout") {
        entry.result = "MOCK_TIMEOUT";
        changed();
        throw new DOMException("Synthetic timeout", "TimeoutError");
      }
      if (scenario === "balance-empty") return respond({ items: [] });
      if (scenario === "balance-zero") return respond({ items: [account("USD", "0")] });
      return respond({
        items: [
          account("BTC", "0.000000000000000001"),
          account("USD", actor === "A" ? "9007199254740993.01" : "42"),
          account("ZZZ", "7"),
        ],
      });
    }
    if (path === "/wallet/transactions" && method === "GET") {
      if (scenario === "denied") return respond({}, 403);
      if (scenario === "history-error") return respond({}, 503);
      if (scenario === "history-empty") return respond({ items: [], nextCursor: null });
      const snapshotActor = actor;
      const assetCode = url.searchParams.get("assetCode") ?? "USD";
      const patch = {
        type: url.searchParams.get("type") ?? "TRANSFER",
        status: url.searchParams.get("status") ?? "COMPLETED",
      };
      const value = {
        items: [
          row(`${snapshotActor}-${url.searchParams.has("cursor") ? "2" : "1"}`, assetCode, patch),
        ],
        nextCursor: url.searchParams.has("cursor") ? null : "cGFnZTI.c2ln",
      };
      if (scenario === "history-delay") {
        // Simulate an upstream response arriving despite caller cancellation.
        return new Promise((resolve) => pending.push(() => resolve(respond(value))));
      }
      if (scenario === "page-error" && url.searchParams.has("cursor") && failPageOnce) {
        failPageOnce = false;
        return respond({}, 503);
      }
      return respond(value);
    }
    if (/^\/wallet\/transactions\/mock-tx-[AB]-[12]$/.test(path) && method === "GET") {
      if (scenario === "detail-error") return respond({}, 503);
      const txId = path.split("/").at(-1)!;
      const entryRow = [...entries]
        .reverse()
        .find((item) => item.path.includes("/wallet/transactions?") && item.result === "MOCK_200");
      const query = new URL(entryRow?.path ?? "/", origin).searchParams;
      return respond({
        ...row("unused", query.get("assetCode") ?? "USD", {
          type: query.get("type") ?? "TRANSFER",
          status: query.get("status") ?? "COMPLETED",
        }),
        id: txId,
      });
    }
    return deny("BLOCKED_UNIMPLEMENTED_MOCK_ENDPOINT");
  };
  return {
    fetch: transport,
    entries,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getVersion: () => version,
    get actor() {
      return actor;
    },
    get scenario() {
      return scenario;
    },
    get pending() {
      return pending.length;
    },
    setScenario(value: Scenario) {
      scenario = value;
      failPageOnce = true;
      changed();
    },
    switchActor() {
      actor = actor === "A" ? "B" : "A";
      signedIn = true;
      changed();
    },
    release() {
      const work = pending.splice(0);
      work.forEach((resolve) => resolve());
      changed();
    },
  };
}
export type MockTransport = ReturnType<typeof createMockTransport>;
