// Identical offline build inputs; output moved to this new release only.
import { defineConfig } from "/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/35cc/fastlink-prime-wallet-dev-release/deliveries/FL-LAUNCH-B17-20261018/wallet-ui-restore-20261023/full-wallet-ui-v1/app/node_modules/@lovable.dev/vite-tanstack-config/dist/index.js";
export default defineConfig({
  tanstackStart: { server: { entry: "server" } },
  nitro: { output: { dir: "/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/35cc/fastlink-prime-wallet-dev-release/deliveries/FL-LAUNCH-B17-20261018/wallet-ui-restore-20261023/full-wallet-ui-v1/data-wiring/approved-readonly/frontend-release/artifact", serverDir: "/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/35cc/fastlink-prime-wallet-dev-release/deliveries/FL-LAUNCH-B17-20261018/wallet-ui-restore-20261023/full-wallet-ui-v1/data-wiring/approved-readonly/frontend-release/artifact/server", publicDir: "/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/35cc/fastlink-prime-wallet-dev-release/deliveries/FL-LAUNCH-B17-20261018/wallet-ui-restore-20261023/full-wallet-ui-v1/data-wiring/approved-readonly/frontend-release/artifact/public" } },
  vite: { envDir: false, cacheDir: "/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/35cc/fastlink-prime-wallet-dev-release/deliveries/FL-LAUNCH-B17-20261018/wallet-ui-restore-20261023/full-wallet-ui-v1/data-wiring/approved-readonly/frontend-release/build-cache",
    define: { "import.meta.env.FASTLINK_PREVIEW_BUILD": "true" },
    build: { emptyOutDir: false } }
});
