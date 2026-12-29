import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export const offlineCsp =
  "default-src 'self'; connect-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";
export default defineConfig({
  root: fileURLToPath(new URL("./", import.meta.url)),
  envDir: false,
  cacheDir: fileURLToPath(new URL("../../node_modules/.vite-wallet-query", import.meta.url)),
  build: {
    outDir: fileURLToPath(new URL("../../dist/account-query-browser", import.meta.url)),
    emptyOutDir: false,
  },
  envPrefix: "OFFLINE_FIXTURE_",
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "reject-real-api",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url?.startsWith("/api")) {
            res.statusCode = 410;
            res.end("NO_BACKEND_PROXY_IN_OFFLINE_FIXTURE");
            return;
          }
          next();
        });
      },
    },
  ],
  define: {
    "import.meta.env.VITE_FASTLINK_API_URL": JSON.stringify("/api"),
    "import.meta.env.VITE_FASTLINK_ENVIRONMENT": JSON.stringify("TEST"),
    "import.meta.env.VITE_FASTLINK_BUILD_SHA": JSON.stringify("OFFLINE-MOCK-NOT-DEPLOYED"),
    "import.meta.env.VITE_FASTLINK_PRODUCT_MODE": JSON.stringify("READ_ONLY_PREVIEW"),
    "import.meta.env.VITE_FASTLINK_PREVIEW_MODE": JSON.stringify("READ_ONLY"),
    "import.meta.env.VITE_FASTLINK_PREVIEW_SCOPE": JSON.stringify("WALLET_ONLY"),
    "import.meta.env.VITE_FASTLINK_CANDIDATE_ID": JSON.stringify("FL-LAUNCH-B13-20261017"),
    "import.meta.env.FASTLINK_PREVIEW_BUILD": "true",
  },
  resolve: { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } },
  server: {
    host: "127.0.0.1",
    port: 4180,
    strictPort: true,
    hmr: false,
    headers: { "Content-Security-Policy": offlineCsp },
    fs: { allow: [fileURLToPath(new URL("../../", import.meta.url))] },
  },
});
