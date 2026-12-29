import { expect, it } from "bun:test";
import {
  consumeResetFragment,
  parseAccountProfile,
  profileIfMatch,
  validDisplayName,
} from "./account-security-contract";
const scope = { customerId: "user-A", tenantId: "tenant-A", environment: "TEST" as const };
const profile = {
  ...scope,
  displayName: "Alice",
  firstName: null,
  lastName: null,
  emailMasked: "a***@example.com",
  emailVerification: "UNKNOWN",
  phoneVerification: "NOT_AVAILABLE",
  version: 1,
  editableFields: ["displayName"],
};
it("accepts only the exact self profile contract", () => {
  expect(parseAccountProfile(profile, scope).displayName).toBe("Alice");
  for (const change of [
    { tenantId: "tenant-B" },
    { customerId: "user-B" },
    { environment: "PRODUCTION" },
    { passwordHash: "forbidden" },
    { emailMasked: "unmasked@example.com" },
    { version: 2147483647 },
    { editableFields: ["email"] },
  ])
    expect(() => parseAccountProfile({ ...profile, ...change }, scope)).toThrow();
});
it("normalizes a separate display name and rejects misleading/bidi/control names", () => {
  expect(validDisplayName(" e\u0301 ")).toBe(true);
  for (const value of ["", " ".repeat(3), "x".repeat(81), "a\nb", "a\u202eb"])
    expect(validDisplayName(value)).toBe(false);
});
it("matches the exact storage version range and If-Match format", () => {
  expect(profileIfMatch(0)).toBe('"profile-v0"');
  expect(profileIfMatch(2147483646)).toBe('"profile-v2147483646"');
  for (const v of [-1, 1.2, NaN, 2147483647]) expect(() => profileIfMatch(v)).toThrow();
});
it("consumes reset fragments without replacing router state or persisting a reset token", () => {
  const state = { __TSR_index: 4, key: "existing-router-state" };
  const token = `${"a".repeat(22)}.${"b".repeat(43)}`;
  let savedState: unknown,
    savedUrl = "";
  const navigation = {
    state,
    replaceState: (next: unknown, _title: string, url: string) => {
      savedState = next;
      savedUrl = url;
    },
  };
  expect(
    consumeResetFragment(
      { hash: `#reset=${token}`, pathname: "/auth", search: "?return=profile" },
      navigation,
    ),
  ).toBe(token);
  expect(savedState).toBe(state);
  expect(savedUrl).toBe("/auth?return=profile");
  expect(JSON.stringify(savedState).includes(token)).toBe(false);
  expect(
    consumeResetFragment({ hash: "#reset=invalid", pathname: "/auth", search: "" }, navigation),
  ).toBe("");
});
