import { createRoot } from "react-dom/client";
import { useState, useSyncExternalStore, type ReactElement } from "react";
import {
  createRouter,
  createRootRoute,
  createRoute,
  RouterProvider,
  Link,
  Outlet,
} from "@tanstack/react-router";
import { BackendSessionProvider, useBackendSession } from "../../src/lib/backend-session";
import { LanguageProvider } from "../../src/lib/i18n";
import { Route as authRoute } from "../../src/routes/auth";
import { ProfilePage } from "../../src/routes/profile";
import { PreviewAssetsPage, PreviewHistoryPage } from "../../src/components/WalletPreviewViews";
import type { MockTransport, Scenario } from "./mock-network";
import "../../src/styles.css";
import { HomePage } from "../../src/routes/index";
import { SessionBoundary } from "../../src/routes/__root";
import { FrontendScope } from "../../src/components/FrontendScope";

export function start(mock: MockTransport) {
  function Layout() {
    return (
      <LanguageProvider>
        <BackendSessionProvider>
          <FixtureShell />
        </BackendSessionProvider>
      </LanguageProvider>
    );
  }
  function FixtureShell() {
    useSyncExternalStore(mock.subscribe, mock.getVersion);
    const { session, refresh, disconnect } = useBackendSession();
    const [epoch, setEpoch] = useState(0);
    const blocked = mock.entries.filter((entry) => entry.result.startsWith("BLOCKED")).length;
    const authWrites = mock.entries.filter(
      (entry) => entry.method === "POST" && /\/auth\/(register|login)$/.test(entry.path),
    ).length;
    return (
      <>
        <header
          style={{
            position: "relative",
            zIndex: 100,
            background: "#172334",
            color: "#fff",
            padding: 12,
            fontSize: 13,
          }}
        >
          <h1 style={{ fontWeight: 700 }}>离线 Mock 验收 · 无真实账户或资金</h1>
          <p role="status">
            隔离自检通过 · connect-src none · 已阻断 {blocked} · Mock认证提交 {authWrites} · 待释放{" "}
            {mock.pending}
          </p>
          <p>当前会话：{session?.customerId ?? "未登录"}</p>
          <nav style={{ display: "flex", gap: 16, margin: "8px 0", flexWrap: "wrap" }}>
            <Link to="/auth">登录/注册</Link>
            <Link to="/profile">账户资料</Link>
            <Link to="/assets/digital">数字资产</Link>
            <Link to="/assets/fiat">法币资产</Link>
            <Link to="/history">钱包历史</Link>
          </nav>
          <label>
            Mock场景{" "}
            <select
              style={{ background: "#172334", border: "1px solid #8ca0bb" }}
              value={mock.scenario}
              onChange={(event) => mock.setScenario(event.target.value as Scenario)}
            >
              <option value="normal">正常响应</option>
              <option value="auth-error">认证失败401</option>
              <option value="refresh-error">会话刷新失败503</option>
              <option value="catalog-error">资产目录失败503</option>
              <option value="balance-zero">真实零值模拟</option>
              <option value="detail-error">详情失败503</option>
              <option value="auth-delay">认证延迟</option>
              <option value="balance-timeout">余额超时</option>
              <option value="session-expired">过期会话</option>
              <option value="balance-error">余额失败503</option>
              <option value="balance-empty">余额空态</option>
              <option value="history-error">历史失败503</option>
              <option value="history-empty">历史空态</option>
              <option value="page-error">下一页首次失败</option>
              <option value="history-delay">历史迟到响应</option>
              <option value="denied">历史拒绝403</option>
              <option value="logout-error">注销失败503</option>
            </select>
          </label>
          <div style={{ display: "flex", gap: 16, marginTop: 8, flexWrap: "wrap" }}>
            <button onClick={() => void disconnect()}>退出合成会话</button>
            <button onClick={() => setEpoch((value) => value + 1)}>重载当前页</button>
            <button onClick={() => mock.release()} disabled={mock.pending === 0}>
              释放迟到响应
            </button>
            <button
              onClick={() => {
                mock.switchActor();
                void refresh();
              }}
            >
              切换合成会话A/B
            </button>
          </div>
          <details>
            <summary>脱敏 Mock 请求记录</summary>
            <pre style={{ maxHeight: 140, overflow: "auto", fontSize: 10 }}>
              {mock.entries
                .map(
                  (entry, index) => `${index + 1}. ${entry.method} ${entry.path} ${entry.result}`,
                )
                .join("\n")}
            </pre>
          </details>
        </header>
        <div key={epoch}>
          <FrontendScope>
            <SessionBoundary />
          </FrontendScope>
        </div>
      </>
    );
  }
  const root = createRootRoute({ component: Layout });
  const AuthPage = authRoute.options.component as () => ReactElement;
  const home = createRoute({
    getParentRoute: () => root,
    path: "/",
    component: HomePage,
  });
  const auth = createRoute({ getParentRoute: () => root, path: "/auth", component: AuthPage });
  const profile = createRoute({
    getParentRoute: () => root,
    path: "/profile",
    component: ProfilePage,
  });
  const digital = createRoute({
    getParentRoute: () => root,
    path: "/assets/digital",
    component: () => <PreviewAssetsPage kind="digital" />,
  });
  const fiat = createRoute({
    getParentRoute: () => root,
    path: "/assets/fiat",
    component: () => <PreviewAssetsPage kind="fiat" />,
  });
  const history = createRoute({
    getParentRoute: () => root,
    path: "/history",
    component: PreviewHistoryPage,
  });
  const cards = createRoute({
    getParentRoute: () => root,
    path: "/cards",
    component: () => (
      <main style={{ padding: 24 }}>
        <h2>Mock认证完成</h2>
        <p>卡业务不在本验收范围，未发起卡服务请求。</p>
        <Link to="/profile">查看当前账户资料</Link>
      </main>
    ),
  });
  const router = createRouter({
    routeTree: root.addChildren([
      home,
      auth,
      profile,
      digital,
      fiat,
      history,
      cards,
      ...["/convert", "/pay", "/transfer", "/deposit", "/withdraw", "/connect"].map((path) =>
        createRoute({
          getParentRoute: () => root,
          path,
          component: () => <p>UNEXPECTED_RESTRICTED_OUTLET</p>,
        }),
      ),
    ]),
  });
  createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
}
