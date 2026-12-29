import type { BackendSession } from "./backend-api";

export type AccountProfile = {
  customerId: string;
  tenantId: string;
  environment: "TEST";
  displayName: string | null;
  firstName: string | null;
  lastName: string | null;
  emailMasked: string | null;
  emailVerification: "VERIFIED" | "UNVERIFIED" | "UNKNOWN";
  phoneVerification: "NOT_AVAILABLE";
  version: number;
  editableFields: ["displayName"];
};
const keys = [
  "customerId",
  "tenantId",
  "environment",
  "displayName",
  "firstName",
  "lastName",
  "emailMasked",
  "emailVerification",
  "phoneVerification",
  "version",
  "editableFields",
]
  .sort()
  .join(",");
export function parseAccountProfile(
  value: unknown,
  scope: Pick<BackendSession, "tenantId" | "customerId" | "environment">,
): AccountProfile {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("资料响应无效");
  const p = value as Record<string, unknown>;
  if (
    Object.keys(p).sort().join(",") !== keys ||
    p.customerId !== scope.customerId ||
    p.tenantId !== scope.tenantId ||
    p.environment !== scope.environment ||
    p.environment !== "TEST" ||
    !Number.isSafeInteger(p.version) ||
    Number(p.version) < 0 ||
    Number(p.version) > 2147483646 ||
    !Array.isArray(p.editableFields) ||
    p.editableFields.length !== 1 ||
    p.editableFields[0] !== "displayName" ||
    p.phoneVerification !== "NOT_AVAILABLE" ||
    !["VERIFIED", "UNVERIFIED", "UNKNOWN"].includes(String(p.emailVerification))
  )
    throw Error("资料字段或账户范围不匹配");
  for (const key of ["displayName", "firstName", "lastName", "emailMasked"]) {
    const field = p[key];
    if (
      field !== null &&
      (typeof field !== "string" ||
        field.length > 254 ||
        [...field].some((char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127))
    )
      throw Error("资料字段格式无效");
  }
  if (
    p.emailMasked !== null &&
    (typeof p.emailMasked !== "string" || !p.emailMasked.includes("***"))
  )
    throw Error("联系人未脱敏");
  return p as AccountProfile;
}
export function validDisplayName(value: string): boolean {
  const name = value.normalize("NFC").trim();
  return (
    [...name].length >= 1 &&
    [...name].length <= 80 &&
    ![...name].some((char) => {
      const code = char.codePointAt(0)!;
      return (
        code < 32 ||
        (code >= 127 && code <= 159) ||
        (code >= 0x202a && code <= 0x202e) ||
        (code >= 0x2066 && code <= 0x2069)
      );
    })
  );
}
export function profileIfMatch(version: number): string {
  if (!Number.isSafeInteger(version) || version < 0 || version > 2147483646)
    throw Error("资料版本无效");
  return `"profile-v${version}"`;
}

export function consumeResetFragment(
  location: { hash: string; pathname: string; search: string },
  navigation: {
    state: unknown;
    replaceState: (state: unknown, title: string, url: string) => void;
  },
): string {
  const token = new URLSearchParams(location.hash.slice(1)).get("reset");
  if (token === null) return "";
  navigation.replaceState(navigation.state, "", location.pathname + location.search);
  return /^[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}$/.test(token) ? token : "";
}
