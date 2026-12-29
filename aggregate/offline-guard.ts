// Default-deny transport. Test-owned fetch mocks may replace it; no real fallback.
globalThis.fetch = (async () => {
  throw new Error("OFFLINE_NETWORK_GUARD_BLOCKED");
}) as typeof fetch;
