import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
  WALLET_TRANSACTION_FILTER_VERSION,
  WALLET_TRANSACTION_PAGE_SIZE,
  backendApi,
  BackendApiError,
  type BackendSession,
  type WalletTransactionStatusFilter,
  type WalletTransactionTypeFilter,
} from "@/lib/backend-api";
import {
  initialWalletAccountState,
  captureWalletBalanceAccountsVersion,
  walletBalanceSessionKey,
  walletAccountReducer,
  walletAccountViewForSession,
} from "@/lib/wallet-account-state";
import {
  initialWalletTransactionState,
  walletTransactionReducer,
  walletTransactionRequestKey,
  walletTransactionViewForScope,
} from "@/lib/wallet-transaction-state";

import {
  backendSessionInvalidationReasonFromError,
  type BackendSessionInvalidator,
} from "@/lib/backend-session-policy";

export type WalletTransactionFilters = {
  type?: WalletTransactionTypeFilter;
  status?: WalletTransactionStatusFilter;
};

type WalletHistoryRefreshInput = {
  scopeKey: string;
  session: BackendSession;
  selectedAssetCode: string;
  type?: WalletTransactionTypeFilter;
  status?: WalletTransactionStatusFilter;
};

function denied(reason: unknown) {
  return reason instanceof BackendApiError && (reason.status === 401 || reason.status === 403);
}

function failure(reason: unknown) {
  return reason instanceof Error ? reason.message : "Railway Backend is unavailable";
}

export function useWalletAccountHistory(
  session: BackendSession | null,
  filters: WalletTransactionFilters = {},
  invalidate?: BackendSessionInvalidator,
) {
  const invalidateRef = useRef(invalidate);
  invalidateRef.current = invalidate;
  const [accountState, dispatchAccount] = useReducer(
    walletAccountReducer,
    initialWalletAccountState,
  );
  const [transactionState, dispatchTransaction] = useReducer(
    walletTransactionReducer,
    initialWalletTransactionState,
  );
  const accountSequence = useRef(0);
  const transactionSequence = useRef(0);
  const activeTransactionRequest = useRef<AbortController | null>(null);
  const authority = useRef({ session, generation: 0 });
  if (authority.current.session !== session)
    authority.current = { session, generation: authority.current.generation + 1 };
  const identity = walletBalanceSessionKey(session);
  const sessionKey = identity ? JSON.stringify([identity, authority.current.generation]) : null;
  const [accountRetry, setAccountRetry] = useState(0);
  const accountRetryPending = useRef(false);
  const accountView = walletAccountViewForSession(accountState, sessionKey);
  const accountsVersionRef = useRef(accountView.accountsVersion);
  accountsVersionRef.current = accountView.accountsVersion;
  const selectedAssetCode = accountView.selectedAssetCode;
  const type = filters.type;
  const status = filters.status;
  const transactionScopeKey =
    session && selectedAssetCode
      ? JSON.stringify([
          sessionKey,
          session.actorId,
          session.expiresAt ?? null,
          session.tenantId,
          session.customerId,
          session.environment,
          selectedAssetCode,
          WALLET_TRANSACTION_FILTER_VERSION,
          type ?? null,
          status ?? null,
        ])
      : null;
  const transactionView = walletTransactionViewForScope(transactionState, transactionScopeKey);
  const refreshInputRef = useRef<WalletHistoryRefreshInput | null>(null);
  refreshInputRef.current =
    session &&
    selectedAssetCode &&
    transactionScopeKey &&
    transactionView.scopeReady &&
    !transactionView.loading
      ? {
          scopeKey: transactionScopeKey,
          session,
          selectedAssetCode,
          type,
          status,
        }
      : null;

  useEffect(() => {
    accountRetryPending.current = false;
    const controller = new AbortController();
    const requestId = ++accountSequence.current;
    const identity = {
      sessionKey,
      requestId,
      accountsVersion: accountsVersionRef.current,
    };
    dispatchAccount({ type: "reset", identity, loading: session !== null });
    if (!session) return () => controller.abort();
    void backendApi
      .walletBalanceAccounts(session.environment, controller.signal)
      .then((accounts) =>
        dispatchAccount({
          type: "loaded",
          identity,
          accounts,
          accountsVersion: captureWalletBalanceAccountsVersion(accounts),
        }),
      )
      .catch((reason) => {
        dispatchAccount({ type: "failed", identity, message: failure(reason) });
        const invalidation = backendSessionInvalidationReasonFromError(reason);
        if (
          invalidation &&
          accountSequence.current === requestId &&
          authority.current.session === session
        )
          invalidateRef.current?.(session, invalidation);
      })
      .finally(() => dispatchAccount({ type: "settled", identity }));
    return () => {
      controller.abort();
      if (accountSequence.current === requestId) accountSequence.current += 1;
    };
  }, [session, sessionKey, accountRetry]);

  useEffect(() => {
    activeTransactionRequest.current?.abort();
    const controller = new AbortController();
    activeTransactionRequest.current = controller;
    const generation = ++transactionSequence.current;
    const requestKey = transactionScopeKey
      ? walletTransactionRequestKey(transactionScopeKey, null, generation)
      : null;
    dispatchTransaction({
      type: "reset",
      scopeKey: transactionScopeKey,
      requestKey,
      loading: transactionScopeKey !== null,
    });
    if (!session || !selectedAssetCode || !requestKey) {
      return () => controller.abort();
    }
    void backendApi
      .walletTransactions(
        session,
        { assetCode: selectedAssetCode, type, status, limit: WALLET_TRANSACTION_PAGE_SIZE },
        controller.signal,
      )
      .then((page) =>
        dispatchTransaction({ requestCursor: null, type: "page", requestKey, page, append: false }),
      )
      .catch((reason) => {
        dispatchTransaction({
          type: "failed",
          requestKey,
          message: failure(reason),
          append: false,
        });
        const invalidation = backendSessionInvalidationReasonFromError(reason);
        if (
          invalidation &&
          activeTransactionRequest.current === controller &&
          authority.current.session === session
        )
          invalidateRef.current?.(session, invalidation);
      })
      .finally(() => {
        if (activeTransactionRequest.current === controller) {
          activeTransactionRequest.current = null;
        }
        dispatchTransaction({ type: "settled", requestKey });
      });
    return () => {
      controller.abort();
      activeTransactionRequest.current?.abort();
      activeTransactionRequest.current = null;
      if (transactionSequence.current === generation) transactionSequence.current += 1;
    };
  }, [selectedAssetCode, session, status, transactionScopeKey, type]);

  const selectAccount = useCallback(
    (assetCode: string) => {
      activeTransactionRequest.current?.abort();
      dispatchAccount({ type: "select", sessionKey, assetCode });
    },
    [sessionKey],
  );

  const refresh = useCallback(() => {
    const input = refreshInputRef.current;
    if (!input) return;
    activeTransactionRequest.current?.abort();
    const controller = new AbortController();
    activeTransactionRequest.current = controller;
    const generation = ++transactionSequence.current;
    const requestKey = walletTransactionRequestKey(input.scopeKey, null, generation);
    dispatchTransaction({ type: "refreshing", scopeKey: input.scopeKey, requestKey });

    void backendApi
      .walletTransactions(
        input.session,
        {
          assetCode: input.selectedAssetCode,
          type: input.type,
          status: input.status,
          limit: WALLET_TRANSACTION_PAGE_SIZE,
        },
        controller.signal,
      )
      .then((page) => dispatchTransaction({ type: "refreshed", requestKey, page }))
      .catch((reason) => {
        if (
          activeTransactionRequest.current !== controller ||
          authority.current.session !== input.session
        )
          return;
        if (denied(reason)) {
          dispatchTransaction({
            type: "reset",
            scopeKey: input.scopeKey,
            requestKey,
            loading: false,
          });
          dispatchTransaction({
            type: "failed",
            requestKey,
            message: "Wallet transaction access denied",
            append: false,
          });
          const invalidation = backendSessionInvalidationReasonFromError(reason);
          if (invalidation) invalidateRef.current?.(input.session, invalidation);
        } else
          dispatchTransaction({
            type: "refresh-failed",
            requestKey,
            message: "Wallet transaction history refresh failed",
          });
      })
      .finally(() => {
        if (activeTransactionRequest.current === controller) {
          activeTransactionRequest.current = null;
        }
        dispatchTransaction({ type: "settled", requestKey });
      });
  }, []);

  const loadMore = useCallback(async () => {
    if (
      !session ||
      transactionState.scopeKey !== transactionScopeKey ||
      !transactionScopeKey ||
      !selectedAssetCode ||
      !transactionState.nextCursor ||
      transactionState.loading ||
      transactionState.loadingMore ||
      transactionState.refreshing ||
      activeTransactionRequest.current !== null
    ) {
      return;
    }
    const requestCursor = transactionState.nextCursor;
    const generation = ++transactionSequence.current;
    const requestKey = walletTransactionRequestKey(transactionScopeKey, requestCursor, generation);
    const controller = new AbortController();
    activeTransactionRequest.current = controller;
    dispatchTransaction({ type: "loading-more", requestKey, requestCursor });
    try {
      const page = await backendApi.walletTransactions(
        session,
        {
          assetCode: selectedAssetCode,
          type,
          status,
          limit: WALLET_TRANSACTION_PAGE_SIZE,
          cursor: requestCursor,
        },
        controller.signal,
      );
      dispatchTransaction({ type: "page", requestKey, requestCursor, page, append: true });
    } catch (reason) {
      if (activeTransactionRequest.current !== controller || authority.current.session !== session)
        return;
      if (denied(reason)) {
        dispatchTransaction({
          type: "reset",
          scopeKey: transactionScopeKey,
          requestKey,
          loading: false,
        });
        const invalidation = backendSessionInvalidationReasonFromError(reason);
        if (invalidation) invalidateRef.current?.(session, invalidation);
      }
      dispatchTransaction({
        type: "failed",
        requestKey,
        message: failure(reason),
        append: !denied(reason),
      });
    } finally {
      if (activeTransactionRequest.current === controller) activeTransactionRequest.current = null;
      dispatchTransaction({ type: "settled", requestKey });
    }
  }, [selectedAssetCode, session, status, transactionScopeKey, transactionState, type]);

  const retryAccounts = useCallback(() => {
    if (!session || !accountView.error || accountView.loading || accountRetryPending.current)
      return;
    accountRetryPending.current = true;
    setAccountRetry((value) => value + 1);
  }, [session, accountView.error, accountView.loading]);

  return {
    retryAccounts,
    canRetryAccounts: Boolean(session && accountView.error && !accountView.loading),
    accounts: accountView,
    transactions: transactionView,
    selectAccount,
    loadMore,
    refresh,
    canRefresh:
      refreshInputRef.current !== null &&
      !transactionView.refreshing &&
      !transactionView.loadingMore,
  };
}
