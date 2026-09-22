import type { BackendSession } from "./backend-api";
import {
  normalizeCregisCreatedDeposit,
  validateCregisDepositInput,
  type CregisCreatedDeposit,
  type CregisDepositInput,
} from "./cregis-deposit-contract";

const STORAGE_PREFIX = "fastlink:cregis-deposit-attempt:v1:";
const ATTEMPT_VERSION = 1 as const;

export type CregisDepositAttemptScope = Readonly<{
  environment: "SANDBOX";
  tenantId: string;
  actorId: string;
  customerId: string;
}>;

export type CregisDepositAttempt = Readonly<{
  version: typeof ATTEMPT_VERSION;
  scope: CregisDepositAttemptScope;
  idempotencyKey: string;
  input: CregisDepositInput;
  startedAt: string;
  phase: "SENDING" | "UNCERTAIN" | "CREATED";
  localOrderId: string | null;
  order: CregisCreatedDeposit | null;
}>;

export type CregisDepositAttemptLoad =
  | Readonly<{ kind: "empty" }>
  | Readonly<{ kind: "ready"; attempt: CregisDepositAttempt }>
  | Readonly<{ kind: "blocked"; message: string }>;

export class CregisDepositAttemptStorageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CregisDepositAttemptStorageError";
  }
}

function nonEmpty(value: unknown, maximum = 256): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maximum;
}

function sameScope(left: CregisDepositAttemptScope, right: CregisDepositAttemptScope): boolean {
  return (
    left.environment === right.environment &&
    left.tenantId === right.tenantId &&
    left.actorId === right.actorId &&
    left.customerId === right.customerId
  );
}

function attemptStorageKey(scope: CregisDepositAttemptScope): string {
  return `${STORAGE_PREFIX}${encodeURIComponent(
    JSON.stringify([scope.environment, scope.tenantId, scope.actorId, scope.customerId]),
  )}`;
}

function parseScope(value: unknown): CregisDepositAttemptScope {
  if (!value || typeof value !== "object") throw new Error("scope is missing");
  const raw = value as Record<string, unknown>;
  if (
    raw.environment !== "SANDBOX" ||
    !nonEmpty(raw.tenantId) ||
    !nonEmpty(raw.actorId) ||
    !nonEmpty(raw.customerId)
  ) {
    throw new Error("scope is invalid");
  }
  return {
    environment: "SANDBOX",
    tenantId: raw.tenantId,
    actorId: raw.actorId,
    customerId: raw.customerId,
  };
}

function parseAttempt(
  value: unknown,
  expectedScope: CregisDepositAttemptScope,
): CregisDepositAttempt {
  if (!value || typeof value !== "object") throw new Error("attempt is missing");
  const raw = value as Record<string, unknown>;
  if (raw.version !== ATTEMPT_VERSION) throw new Error("version is invalid");
  const scope = parseScope(raw.scope);
  if (!sameScope(scope, expectedScope)) throw new Error("scope does not match");
  if (!nonEmpty(raw.idempotencyKey, 128)) throw new Error("idempotency key is invalid");
  if (!nonEmpty(raw.startedAt, 64) || !Number.isFinite(Date.parse(raw.startedAt))) {
    throw new Error("start time is invalid");
  }
  if (!(["SENDING", "UNCERTAIN", "CREATED"] as const).includes(raw.phase as never)) {
    throw new Error("phase is invalid");
  }
  if (!raw.input || typeof raw.input !== "object") throw new Error("input is invalid");
  const inputRecord = raw.input as Record<string, unknown>;
  if (typeof inputRecord.networkId !== "string" || typeof inputRecord.amount !== "string") {
    throw new Error("input is invalid");
  }
  const input = validateCregisDepositInput(inputRecord.networkId, inputRecord.amount);
  if (inputRecord.assetCode !== "USDT") throw new Error("asset is invalid");
  const localOrderId = raw.localOrderId;
  if (localOrderId !== null && !nonEmpty(localOrderId, 128)) {
    throw new Error("order id is invalid");
  }
  let order: CregisCreatedDeposit | null = null;
  if (raw.order !== null) {
    order = normalizeCregisCreatedDeposit(raw.order, input);
    if (localOrderId !== order.localOrderId) throw new Error("order id does not match");
  }
  if (raw.phase === "CREATED" && (!localOrderId || !order)) {
    throw new Error("created attempt is incomplete");
  }
  if (raw.phase !== "CREATED" && (localOrderId !== null || order !== null)) {
    throw new Error("unconfirmed attempt contains an order");
  }
  return {
    version: ATTEMPT_VERSION,
    scope,
    idempotencyKey: raw.idempotencyKey,
    input,
    startedAt: raw.startedAt,
    phase: raw.phase as CregisDepositAttempt["phase"],
    localOrderId,
    order,
  };
}

function writeAndVerify(storage: Storage, attempt: CregisDepositAttempt): void {
  const key = attemptStorageKey(attempt.scope);
  try {
    const serialized = JSON.stringify(attempt);
    storage.setItem(key, serialized);
    const persisted = storage.getItem(key);
    if (persisted !== serialized) throw new Error("stored value did not round-trip");
    parseAttempt(JSON.parse(persisted), attempt.scope);
  } catch {
    throw new CregisDepositAttemptStorageError(
      "无法安全保存充值尝试，已阻止创建订单。请勿重复提交。",
    );
  }
}

export function cregisDepositAttemptScope(session: BackendSession): CregisDepositAttemptScope {
  if (
    session.environment !== "SANDBOX" ||
    !nonEmpty(session.tenantId) ||
    !nonEmpty(session.actorId) ||
    !nonEmpty(session.customerId)
  ) {
    throw new Error("A matching SANDBOX identity is required");
  }
  return {
    environment: "SANDBOX",
    tenantId: session.tenantId,
    actorId: session.actorId,
    customerId: session.customerId,
  };
}

export function browserCregisDepositAttemptStorage(): Storage | null {
  try {
    return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadCregisDepositAttempt(
  storage: Storage | null,
  scope: CregisDepositAttemptScope,
): CregisDepositAttemptLoad {
  if (!storage) {
    return { kind: "blocked", message: "本地安全存储不可用，已阻止创建充值订单。" };
  }
  try {
    const serialized = storage.getItem(attemptStorageKey(scope));
    if (serialized === null) return { kind: "empty" };
    return { kind: "ready", attempt: parseAttempt(JSON.parse(serialized), scope) };
  } catch {
    return {
      kind: "blocked",
      message: "本地未决充值信息损坏或无法读取，已阻止新建订单。",
    };
  }
}

export function beginCregisDepositAttempt(
  storage: Storage | null,
  scope: CregisDepositAttemptScope,
  input: CregisDepositInput,
  idempotencyKey: string,
  now = new Date(),
): CregisDepositAttempt {
  const existing = loadCregisDepositAttempt(storage, scope);
  if (existing.kind === "blocked") throw new CregisDepositAttemptStorageError(existing.message);
  if (existing.kind === "ready") {
    throw new CregisDepositAttemptStorageError(
      "已有未决充值尝试，已阻止重复创建。请先核对现有订单。",
    );
  }
  if (!storage || !nonEmpty(idempotencyKey, 128)) {
    throw new CregisDepositAttemptStorageError("无法建立安全的充值尝试，已阻止创建订单。");
  }
  const attempt: CregisDepositAttempt = {
    version: ATTEMPT_VERSION,
    scope,
    idempotencyKey,
    input: validateCregisDepositInput(input.networkId, input.amount),
    startedAt: now.toISOString(),
    phase: "SENDING",
    localOrderId: null,
    order: null,
  };
  writeAndVerify(storage, attempt);
  return attempt;
}

export function markCregisDepositAttemptUncertain(
  storage: Storage | null,
  attempt: CregisDepositAttempt,
): CregisDepositAttempt {
  const next = { ...attempt, phase: "UNCERTAIN" as const };
  if (!storage) throw new CregisDepositAttemptStorageError("本地安全存储不可用。");
  writeAndVerify(storage, next);
  return next;
}

export function markCregisDepositAttemptCreated(
  storage: Storage | null,
  attempt: CregisDepositAttempt,
  order: CregisCreatedDeposit,
): CregisDepositAttempt {
  const next: CregisDepositAttempt = {
    ...attempt,
    phase: "CREATED",
    localOrderId: order.localOrderId,
    order,
  };
  if (!storage) throw new CregisDepositAttemptStorageError("本地安全存储不可用。");
  writeAndVerify(storage, next);
  return next;
}

export function clearCregisDepositAttempt(
  storage: Storage | null,
  scope: CregisDepositAttemptScope,
): void {
  if (!storage) throw new CregisDepositAttemptStorageError("本地安全存储不可用。");
  try {
    const key = attemptStorageKey(scope);
    storage.removeItem(key);
    if (storage.getItem(key) !== null) throw new Error("stored value was not removed");
  } catch {
    throw new CregisDepositAttemptStorageError("无法确认本地未决状态已清除，已继续阻止创建订单。");
  }
}
