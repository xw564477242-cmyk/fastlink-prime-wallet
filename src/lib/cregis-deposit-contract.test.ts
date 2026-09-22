import { describe, expect, it } from "bun:test";
import {
  CREGIS_DEPOSIT_NETWORK_ID,
  normalizeCregisCreatedDeposit,
  normalizeCregisDepositOrder,
  validateCregisDepositInput,
} from "./cregis-deposit-contract";

const input = { assetCode: "USDT" as const, networkId: CREGIS_DEPOSIT_NETWORK_ID, amount: "0.10" };
const order = {
  localOrderId: "order_1234",
  externalProviderOrderId: "provider_1234",
  providerType: "CREGIS",
  direction: "DEPOSIT",
  assetType: "CRYPTO",
  assetCode: "USDT",
  networkId: input.networkId,
  amount: input.amount,
  status: "CREATED",
  createdAt: "2026-09-18T00:00:00Z",
  updatedAt: "2026-09-18T00:00:00Z",
};

describe("FastLink Cregis deposit projection", () => {
  it("preserves the input decimal string and rejects invalid amounts", () => {
    expect(validateCregisDepositInput(CREGIS_DEPOSIT_NETWORK_ID, "0.10")).toEqual(input);
    for (const amount of ["0", "0.000", "1e2", "-1", "01", "1.1234567890123456789"]) {
      expect(() => validateCregisDepositInput(CREGIS_DEPOSIT_NETWORK_ID, amount)).toThrow();
    }
    expect(() => validateCregisDepositInput("tron:mainnet", "1")).toThrow();
  });

  it("maps Create payment details and keeps Query without payment details", () => {
    const created = normalizeCregisCreatedDeposit(
      {
        ...order,
        checkoutUrl: "https://payment.example/checkout",
        paymentAddress: "sandbox-address",
      },
      input,
    );
    expect(created.amount).toBe("0.10");
    expect(created.paymentAddress).toBe("sandbox-address");
    const queried = normalizeCregisDepositOrder(
      { ...order, amount: "0.1", status: "PENDING" },
      input,
      "order_1234",
    );
    expect(queried.status).toBe("PENDING");
    expect("checkoutUrl" in queried).toBe(false);
  });

  it("treats replay with omitted payment details as unavailable", () => {
    expect(normalizeCregisCreatedDeposit(order, input).checkoutUrl).toBeNull();
    expect(
      normalizeCregisCreatedDeposit({ ...order, checkoutUrl: null, paymentAddress: null }, input)
        .paymentAddress,
    ).toBeNull();
  });

  it("rejects missing, changed or malformed identifiers, amounts and status", () => {
    for (const raw of [
      { ...order, amount: 0.1 },
      { ...order, amount: "0.2" },
      { ...order, status: "SUCCESS" },
      { ...order, providerType: "THREDD" },
      { ...order, localOrderId: "another" },
      { ...order, checkoutUrl: 42 },
    ]) {
      const parse = () =>
        "checkoutUrl" in raw
          ? normalizeCregisCreatedDeposit(raw, input)
          : normalizeCregisDepositOrder(raw, input, "order_1234");
      expect(parse).toThrow();
    }
  });
});
