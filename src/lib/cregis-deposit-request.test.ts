import { afterEach, describe, expect, it } from "bun:test";
import { BackendApiError, backendApi, type BackendSession } from "./backend-api";
import { CREGIS_DEPOSIT_NETWORK_ID } from "./cregis-deposit-contract";

const originalFetch = globalThis.fetch;
const originalDocument = globalThis.document;
const session: BackendSession = {
  actorId: "actor_1",
  tenantId: "tenant_1",
  customerId: "customer_1",
  environment: "SANDBOX",
  expiresAt: "2099-01-01T00:00:00Z",
};
const input = { assetCode: "USDT" as const, networkId: CREGIS_DEPOSIT_NETWORK_ID, amount: "0.10" };
const order = {
  localOrderId: "order_1234",
  externalProviderOrderId: "external_123",
  providerType: "CREGIS",
  direction: "DEPOSIT",
  assetType: "CRYPTO",
  assetCode: "USDT",
  networkId: CREGIS_DEPOSIT_NETWORK_ID,
  amount: "0.10",
  status: "PENDING",
  createdAt: "2026-09-18T00:00:00Z",
  updatedAt: "2026-09-18T00:00:00Z",
};

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalDocument === undefined) {
    delete (globalThis as { document?: Document }).document;
  } else {
    globalThis.document = originalDocument;
  }
});

describe("Cregis deposit request boundary (synthetic responses only)", () => {
  it("posts through same-origin /api with Cookie strategy, CSRF and exact string amount", async () => {
    let calls = 0;
    globalThis.document = { cookie: "fastlink_csrf=synthetic-csrf" } as Document;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls++;
      expect(url).toBe("/api/v2/wallet/third-party/deposits");
      expect(init.credentials).toBe("include");
      expect(init.method).toBe("POST");
      expect(init.cache).toBe("no-store");
      expect(new Headers(init.headers).get("Idempotency-Key")).toBe("deposit-key-1234");
      expect(new Headers(init.headers).get("X-CSRF-Token")).toBe("synthetic-csrf");
      expect(new Headers(init.headers).has("Authorization")).toBe(false);
      expect(JSON.parse(String(init.body))).toEqual(input);
      return new Response(
        JSON.stringify({ ...order, checkoutUrl: null, paymentAddress: "sandbox-address" }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;
    const result = await backendApi.createCregisDeposit(session, input, "deposit-key-1234");
    expect(calls).toBe(1);
    expect(result.paymentAddress).toBe("sandbox-address");
    expect(result.amount).toBe("0.10");
  });

  it("GETs only an existing exact order and ignores payment fields on Query", async () => {
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      expect(url).toBe("/api/v2/wallet/third-party/orders/order_1234");
      expect(init.credentials).toBe("include");
      return new Response(JSON.stringify(order), { status: 200 });
    }) as typeof fetch;
    expect((await backendApi.cregisDepositOrder(session, "order_1234", input)).status).toBe(
      "PENDING",
    );
  });

  it("rejects wrong environment before fetching and preserves 401/403", async () => {
    let calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      return new Response(JSON.stringify({ code: "NO_ACCESS" }), { status: 403 });
    }) as unknown as typeof fetch;
    expect(
      backendApi.createCregisDeposit(
        { ...session, environment: "TEST" },
        input,
        "deposit-key-1234",
      ),
    ).rejects.toBeInstanceOf(BackendApiError);
    expect(calls).toBe(0);
    try {
      await backendApi.createCregisDeposit(session, input, "deposit-key-1234");
      throw new Error("Expected a 403");
    } catch (error) {
      expect(error).toBeInstanceOf(BackendApiError);
      expect((error as BackendApiError).status).toBe(403);
    }
    expect(calls).toBe(1);
  });
});
