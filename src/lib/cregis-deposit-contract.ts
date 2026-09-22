// Frontend projection of the FastLink third-party deposit contract. It is not
// a direct Cregis API client. The controlled FastLink catalog maps this CAIP-2
// identifier to Cregis TEST's TRON / USDT-TRC20 payment option.
export const CREGIS_DEPOSIT_NETWORK_ID = "tron:728126428" as const;
export const CREGIS_DEPOSIT_NETWORK_LABEL = "TRON · USDT-TRC20" as const;
export type CregisDepositInput = Readonly<{
  assetCode: "USDT";
  networkId: string;
  amount: string;
}>;

export const CREGIS_DEPOSIT_STATUSES = [
  "CREATED",
  "PENDING",
  "CONFIRMED",
  "FAILED",
  "REVERSED",
  "MANUAL_REVIEW",
] as const;

export type CregisDepositStatus = (typeof CREGIS_DEPOSIT_STATUSES)[number];

export type CregisDepositOrder = Readonly<{
  localOrderId: string;
  externalProviderOrderId: string | null;
  providerType: "CREGIS";
  direction: "DEPOSIT";
  assetType: string;
  assetCode: "USDT";
  networkId: string;
  amount: string;
  status: CregisDepositStatus;
  createdAt: string;
  updatedAt: string;
}>;

export type CregisCreatedDeposit = CregisDepositOrder &
  Readonly<{
    checkoutUrl: string | null;
    paymentAddress: string | null;
  }>;

const amountPattern = /^(?:0|[1-9]\d{0,17})(?:\.\d{1,18})?$/;

function sameDecimalValue(left: string, right: string): boolean {
  if (!amountPattern.test(left) || !amountPattern.test(right)) return false;
  const canonical = (value: string) => value.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
  return canonical(left) === canonical(right);
}

export function validateCregisDepositInput(networkId: string, amount: string): CregisDepositInput {
  // Preserve the user's exact decimal digits; never convert via Number.
  if (networkId !== CREGIS_DEPOSIT_NETWORK_ID) throw new Error("充值网络未获批准");
  if (!amountPattern.test(amount) || /^0(?:\.0+)?$/.test(amount)) {
    throw new Error("金额须为正的十进制字符串（最多18位整数和18位小数）");
  }
  return { assetCode: "USDT", networkId, amount };
}

function record(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("充值订单响应格式无法识别");
  }
  return value as Record<string, unknown>;
}

function requiredString(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new Error("充值订单缺少必填字段");
  return value;
}

function optionalString(value: unknown): string | null {
  if (value === null) return null;
  return requiredString(value);
}

export function normalizeCregisDepositOrder(
  raw: unknown,
  expected: CregisDepositInput,
  expectedId?: string,
): CregisDepositOrder {
  const value = record(raw);
  const status = requiredString(value.status);
  const order: CregisDepositOrder = {
    localOrderId: requiredString(value.localOrderId),
    externalProviderOrderId: optionalString(value.externalProviderOrderId),
    providerType: requiredString(value.providerType) as "CREGIS",
    direction: requiredString(value.direction) as "DEPOSIT",
    assetType: requiredString(value.assetType),
    assetCode: requiredString(value.assetCode) as "USDT",
    networkId: requiredString(value.networkId),
    amount: requiredString(value.amount),
    status: status as CregisDepositStatus,
    createdAt: requiredString(value.createdAt),
    updatedAt: requiredString(value.updatedAt),
  };
  if (
    !/^[A-Za-z0-9_-]{1,128}$/.test(order.localOrderId) ||
    order.providerType !== "CREGIS" ||
    order.direction !== "DEPOSIT" ||
    order.assetCode !== expected.assetCode ||
    order.networkId !== expected.networkId ||
    !sameDecimalValue(order.amount, expected.amount) ||
    !CREGIS_DEPOSIT_STATUSES.includes(order.status) ||
    (expectedId !== undefined && order.localOrderId !== expectedId)
  )
    throw new Error("充值订单与当前请求不匹配");
  return order;
}

export function normalizeCregisCreatedDeposit(
  raw: unknown,
  expected: CregisDepositInput,
): CregisCreatedDeposit {
  const value = record(raw);
  const order = normalizeCregisDepositOrder(value, expected);
  // Replay may return publicOrder without payment fields. Treat omitted values
  // as unavailable, never fabricate a URL/address or infer payment success.
  return {
    ...order,
    checkoutUrl: value.checkoutUrl === undefined ? null : optionalString(value.checkoutUrl),
    paymentAddress:
      value.paymentAddress === undefined ? null : optionalString(value.paymentAddress),
  };
}

export function cregisDepositStatusLabel(status: CregisDepositStatus): string {
  switch (status) {
    case "CREATED":
      return "订单已创建，待处理";
    case "PENDING":
      return "处理中，尚未确认到账";
    case "CONFIRMED":
      return "支付状态已确认，等待钱包入账确认";
    case "FAILED":
      return "订单已过期或失败";
    case "REVERSED":
      return "订单已冲正";
    case "MANUAL_REVIEW":
      return "需要人工复核";
  }
}
