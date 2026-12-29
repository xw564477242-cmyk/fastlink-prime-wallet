import { createMockTransport } from "./mock-network";

const mock = createMockTransport(location.origin);
const denied = () => {
  throw new TypeError("OFFLINE_ONLY_TRANSPORT_BLOCKED");
};
// Freeze the transport before importing any production module.
Object.defineProperty(globalThis, "fetch", {
  value: mock.fetch,
  writable: false,
  configurable: false,
});
for (const key of ["XMLHttpRequest", "WebSocket", "EventSource", "Worker", "SharedWorker"]) {
  Object.defineProperty(globalThis, key, {
    value: class {
      constructor() {
        denied();
      }
    },
    writable: false,
    configurable: false,
  });
}
Object.defineProperty(navigator, "sendBeacon", {
  value: denied,
  writable: false,
  configurable: false,
});
document.addEventListener(
  "click",
  (event) => {
    const link = (event.target as Element)?.closest("a");
    if (link && new URL(link.href, location.href).origin !== location.origin) {
      event.preventDefault();
      denied();
    }
  },
  true,
);

// These checks invoke the frozen mock only. They never perform a real network request.
const checks = await Promise.allSettled([
  fetch("https://nonlocal.invalid/api/v1/session"),
  fetch("http://127.0.0.1:9999/api/v1/session"),
  fetch("/api/v1/wallet/transfers", { method: "POST" }),
]);
if (checks.some((check) => check.status !== "rejected")) throw Error("ISOLATION_PREFLIGHT_FAILED");
const { start } = await import("./app");
start(mock);
