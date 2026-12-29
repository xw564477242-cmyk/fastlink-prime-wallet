globalThis.fetch = async () => {
  throw new Error("OFFLINE_NETWORK_GUARD_BLOCKED");
};
