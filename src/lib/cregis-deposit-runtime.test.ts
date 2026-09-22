import { describe, expect, it } from "bun:test";
import {
  CREGIS_DEPOSIT_CREATE_FLAG,
  resolveCregisDepositCreateEnabled,
} from "./cregis-deposit-runtime";

describe("Cregis deposit create gate", () => {
  it("is enabled only by the explicit string true", () => {
    expect(CREGIS_DEPOSIT_CREATE_FLAG).toBe("VITE_FASTLINK_CREGIS_DEPOSIT_CREATE_ENABLED");
    for (const value of [undefined, null, "", "false", "1", "yes", "invalid"]) {
      expect(resolveCregisDepositCreateEnabled(value)).toBe(false);
    }
    expect(resolveCregisDepositCreateEnabled(" true ")).toBe(true);
    expect(resolveCregisDepositCreateEnabled("TRUE")).toBe(true);
  });
});
