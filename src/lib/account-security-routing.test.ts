import { expect, it } from "bun:test";
import { walletRequestAllowed, walletRouteAllowed } from "../launch/b10-policy";
import { previewRequestAllowed } from "../launch/preview-readonly-policy";
it("opens only exact recovery endpoints and the one profile PATCH, never contact or financial writes", () => {
  expect(walletRouteAllowed("/profile")).toBe(true);
  for (const [path, method] of [
    ["/v1/profile", "GET"],
    ["/v1/profile", "PATCH"],
    ["/v1/auth/password-reset/request", "POST"],
    ["/v1/auth/password-reset/confirm", "POST"],
  ])
    expect(walletRequestAllowed(path, method)).toBe(true);
  for (const [path, method] of [
    ["/v1/profile?tenantId=other", "PATCH"],
    ["/v1/profile/email", "PATCH"],
    ["/v1/wallet/balances", "PATCH"],
    ["/v1/profile", "DELETE"],
    ["/v1/auth/password-reset/request?email=x", "POST"],
    ["/v1/auth/password-reset/confirm/extra", "POST"],
  ])
    expect(walletRequestAllowed(path, method)).toBe(false);
});
it("wallet preview policy has the same exact routes and rejects an Admin-only scope", () => {
  expect(previewRequestAllowed("/api/v1/profile", "PATCH", "WALLET_ONLY")).toBe(true);
  expect(previewRequestAllowed("/api/v1/auth/password-reset/confirm", "POST", "WALLET_ONLY")).toBe(
    true,
  );
  expect(previewRequestAllowed("/api/v1/profile", "PATCH", "ADMIN_ONLY")).toBe(false);
  expect(previewRequestAllowed("/api/v1/profile?tenantId=other", "PATCH", "WALLET_ONLY")).toBe(
    false,
  );
  expect(previewRequestAllowed("/api/v1/wallet/balances", "PATCH", "WALLET_ONLY")).toBe(false);
});
