import { useCallback, useEffect, useRef, useState } from "react";
import { backendApi, type BackendSession, type WalletAssetCatalog } from "@/lib/backend-api";
import { walletBalanceSessionKey } from "@/lib/wallet-account-state";
import {
  backendSessionInvalidationReasonFromError,
  type BackendSessionInvalidator,
} from "@/lib/backend-session-policy";
import { clientRequestAllowed } from "@/lib/launch-readonly-policy";
import { useHomeWalletBalances } from "./use-home-wallet-balances";

// Classification is public backend metadata, never a client-side currency guess.
export function usePreviewWalletBalances(
  session: BackendSession | null,
  invalidate?: BackendSessionInvalidator,
) {
  const balanceAllowed = clientRequestAllowed("/v1/wallet/balances");
  const catalogAllowed = clientRequestAllowed("/v1/wallet/assets");
  const balances = useHomeWalletBalances(balanceAllowed ? session : null, invalidate);
  const authority = useRef({ session, generation: 0 });
  if (authority.current.session !== session)
    authority.current = { session, generation: authority.current.generation + 1 };
  const identity = balanceAllowed && catalogAllowed ? walletBalanceSessionKey(session) : null;
  const scopeKey = identity ? JSON.stringify([identity, authority.current.generation]) : null;
  const [attempt, setAttempt] = useState(0);
  const busy = useRef(false);
  const invalidateRef = useRef(invalidate);
  invalidateRef.current = invalidate;
  const [catalogState, setCatalogState] = useState<{
    scopeKey: string | null;
    catalog: WalletAssetCatalog | null;
    loading: boolean;
    failed: boolean;
  }>({ scopeKey: null, catalog: null, loading: false, failed: false });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    busy.current = scopeKey !== null;
    setCatalogState({ scopeKey, catalog: null, loading: scopeKey !== null, failed: false });
    if (!session || !scopeKey) return () => controller.abort();
    void backendApi
      .walletAssets(session, controller.signal)
      .then(
        (catalog) => {
          if (active && authority.current.session === session)
            setCatalogState({ scopeKey, catalog, loading: false, failed: false });
        },
        (reason: unknown) => {
          if (active && authority.current.session === session) {
            setCatalogState({ scopeKey, catalog: null, loading: false, failed: true });
            const invalidation = backendSessionInvalidationReasonFromError(reason);
            if (invalidation) invalidateRef.current?.(session, invalidation);
          }
        },
      )
      .finally(() => {
        if (active && authority.current.session === session) busy.current = false;
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [scopeKey, session, attempt]);

  const catalog = catalogState.scopeKey === scopeKey ? catalogState.catalog : null;
  const { canRefresh: canRefreshBalances, refresh: refreshBalances } = balances;
  const refresh = useCallback(() => {
    if (!scopeKey || busy.current || !canRefreshBalances) return;
    busy.current = true;
    refreshBalances();
    setAttempt((value) => value + 1);
  }, [scopeKey, canRefreshBalances, refreshBalances]);
  return {
    ...balances,
    refresh,
    canRefresh: scopeKey !== null && balances.canRefresh && !catalogState.loading,
    supported: balanceAllowed && catalogAllowed,
    catalog,
    catalogLoading:
      scopeKey !== null && (catalogState.scopeKey !== scopeKey || catalogState.loading),
    catalogFailed: catalogState.scopeKey === scopeKey && catalogState.failed,
  };
}
