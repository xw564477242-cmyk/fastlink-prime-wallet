import { afterEach, expect, it } from "bun:test";
process.env.VITE_FASTLINK_API_URL = "/api";
process.env.VITE_FASTLINK_ENVIRONMENT = "TEST";
process.env.VITE_FASTLINK_PRODUCT_MODE = "SDK_CONTRACT";
delete process.env.VITE_FASTLINK_PREVIEW_MODE;
delete process.env.VITE_FASTLINK_CANDIDATE_ID;
const { backendAccountSecurityApi } = await import("./backend-api");
const original = globalThis.fetch;
const offlineFetch = (reply: () => Response): typeof fetch =>
  Object.assign(async () => reply(), { preconnect: () => {} });
afterEach(() => {
  globalThis.fetch = original;
});
it("requires the exact no-content confirmation instead of treating a generic 200 as reset success", async () => {
  globalThis.fetch = offlineFetch(() => Response.json({ status: "ok" }));
  await expect(
    backendAccountSecurityApi.confirmReset({
      token: "unit-only-not-issued",
      newPassword: "unit-only-password",
    }),
  ).rejects.toMatchObject({ code: "AUTH_RESPONSE_CONTRACT_INVALID" });
  globalThis.fetch = offlineFetch(() => new Response(null, { status: 204 }));
  await expect(
    backendAccountSecurityApi.confirmReset({
      token: "unit-only-not-issued",
      newPassword: "unit-only-password",
    }),
  ).resolves.toBeUndefined();
});
it("requires a 202 acceptance with no delivery/existence fields", async () => {
  const input = { tenantId: "unit-workspace", email: "unit@example.com" };
  globalThis.fetch = offlineFetch(() =>
    Response.json({ status: "ACCEPTED", message: "generic" }, { status: 200 }),
  );
  await expect(backendAccountSecurityApi.requestReset(input)).rejects.toMatchObject({
    code: "AUTH_RESPONSE_CONTRACT_INVALID",
  });
  globalThis.fetch = offlineFetch(() =>
    Response.json({ status: "ACCEPTED", message: "generic", delivered: true }, { status: 202 }),
  );
  await expect(backendAccountSecurityApi.requestReset(input)).rejects.toThrow();
  globalThis.fetch = offlineFetch(() =>
    Response.json({ status: "ACCEPTED", message: "generic" }, { status: 202 }),
  );
  await expect(backendAccountSecurityApi.requestReset(input)).resolves.toBeUndefined();
});
