import { describe, expect, it } from "bun:test";
import type { BackendSession } from "./backend-api";
import {
  beginCregisDepositAttempt,
  clearCregisDepositAttempt,
  cregisDepositAttemptScope,
  loadCregisDepositAttempt,
  markCregisDepositAttemptCreated,
  markCregisDepositAttemptUncertain,
} from "./cregis-deposit-attempt";
import { CREGIS_DEPOSIT_NETWORK_ID } from "./cregis-deposit-contract";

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
    if (this.failRead) throw new Error("read failed");
    return this.values.get(key) ?? null;
  }
  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }
  removeItem(key: string) {
    if (this.failWrite) throw new Error("remove failed");
    this.values.delete(key);
  }
  setItem(key: string, value: string) {
    if (this.failWrite) throw new Error("write failed");
    this.values.set(key, value);
  }
}

const session = (patch: Partial<BackendSession> = {}): BackendSession => ({
  actorId: "actor-a",
  tenantId: "tenant-a",
  customerId: "customer-a",
  environment: "SANDBOX",
  expiresAt: "2099-01-01T00:00:00Z",
  ...patch,
});
const input = {
  assetCode: "USDT" as const,
  networkId: CREGIS_DEPOSIT_NETWORK_ID,
  amount: "0.10",
};
const order = {
  localOrderId: "order_1234",
  externalProviderOrderId: "provider_1234",
  providerType: "CREGIS" as const,
  direction: "DEPOSIT" as const,
  assetType: "CRYPTO" as const,
  assetCode: "USDT" as const,
  networkId: CREGIS_DEPOSIT_NETWORK_ID,
  amount: "0.10",
  status: "PENDING" as const,
  createdAt: "2026-09-22T00:00:00Z",
  updatedAt: "2026-09-22T00:00:00Z",
  checkoutUrl: "https://checkout.example/order",
  paymentAddress: "sandbox-address",
};

describe("persisted Cregis deposit attempts", () => {
  it("persists before send and restores the same idempotency key", () => {
    const storage = new MemoryStorage();
    const scope = cregisDepositAttemptScope(session());
    beginCregisDepositAttempt(storage, scope, input, "idempotency-key-1234");
    const restored = loadCregisDepositAttempt(storage, scope);
    expect(restored.kind).toBe("ready");
    if (restored.kind === "ready") {
      expect(restored.attempt.idempotencyKey).toBe("idempotency-key-1234");
      expect(restored.attempt.phase).toBe("SENDING");
      expect(restored.attempt.localOrderId).toBeNull();
    }
  });

  it("keeps users, tenants and environments isolated", () => {
    const storage = new MemoryStorage();
    const first = cregisDepositAttemptScope(session());
    beginCregisDepositAttempt(storage, first, input, "idempotency-key-1234");
    expect(loadCregisDepositAttempt(storage, first).kind).toBe("ready");
    expect(
      loadCregisDepositAttempt(storage, cregisDepositAttemptScope(session({ actorId: "actor-b" })))
        .kind,
    ).toBe("empty");
    expect(
      loadCregisDepositAttempt(
        storage,
        cregisDepositAttemptScope(session({ tenantId: "tenant-b" })),
      ).kind,
    ).toBe("empty");
    expect(() => cregisDepositAttemptScope(session({ environment: "TEST" }))).toThrow();
  });

  it("restores uncertain and created attempts without credentials", () => {
    const storage = new MemoryStorage();
    const scope = cregisDepositAttemptScope(session());
    const started = beginCregisDepositAttempt(storage, scope, input, "idempotency-key-1234");
    markCregisDepositAttemptUncertain(storage, started);
    const uncertain = loadCregisDepositAttempt(storage, scope);
    expect(uncertain.kind === "ready" && uncertain.attempt.phase).toBe("UNCERTAIN");
    clearCregisDepositAttempt(storage, scope);
    const restarted = beginCregisDepositAttempt(storage, scope, input, "idempotency-key-5678");
    markCregisDepositAttemptCreated(storage, restarted, order);
    const created = loadCregisDepositAttempt(storage, scope);
    expect(created.kind === "ready" && created.attempt.order?.localOrderId).toBe("order_1234");
    const serialized = [...storage.values.values()].join("");
    expect(serialized).not.toContain("cookie");
    expect(serialized).not.toContain("token");
  });

  it("blocks on unavailable, corrupt or failing storage", () => {
    const scope = cregisDepositAttemptScope(session());
    expect(loadCregisDepositAttempt(null, scope).kind).toBe("blocked");
    const corrupt = new MemoryStorage();
    corrupt.values.set([...new MemoryStorage().values.keys()][0] ?? "unused", "bad");
    const valid = new MemoryStorage();
    beginCregisDepositAttempt(valid, scope, input, "idempotency-key-1234");
    const key = [...valid.values.keys()][0];
    corrupt.values.clear();
    corrupt.values.set(key, "{not-json");
    expect(loadCregisDepositAttempt(corrupt, scope).kind).toBe("blocked");
    const failing = new MemoryStorage();
    failing.failWrite = true;
    expect(() =>
      beginCregisDepositAttempt(failing, scope, input, "idempotency-key-1234"),
    ).toThrow();
    failing.failWrite = false;
    failing.failRead = true;
    expect(loadCregisDepositAttempt(failing, scope).kind).toBe("blocked");
  });
});
