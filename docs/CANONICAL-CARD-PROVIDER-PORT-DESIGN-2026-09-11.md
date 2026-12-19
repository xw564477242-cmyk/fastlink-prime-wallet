# Canonical Card Provider Port 设计

**设计日期：** 2026-09-11  
**状态：** DESIGN ONLY — NO RUNTIME CHANGE  
**输入基线：** [Cards 三套 Provider 抽象与执行链路只读盘点](./CARDS-PROVIDER-CHAINS-INVENTORY-2026-09-11.md)  
**决策补充：** 2026-09-11 三项前置取证及总控闸门裁决（Historical Card Binding / Legacy API Traffic / DEV Provider Mode）  
**设计约束：** 所有发行商接入均通过可拔插 Adapter；租户使用唯一、Provider 中立的 FastLink API

## 1. 设计目标与不变量

本设计把链路 A 的终端业务状态机和严格 DTO、链路 B 的真实供应商能力、链路 C 的租户配置/解析思路，以及独立的 `CardTransactionProvider` 收敛到一个 canonical 设计中。

以下不变量不可破坏：

1. Controller 与 Application Service 不出现具体供应商分支；
2. 租户 API 不接受或返回 Provider kind、外部 Card ID、外部 Transaction ID 或原始 Provider payload；
3. 新卡创建按 `tenant + environment + capability` 解析；
4. 已有 Card 如具备 `bindingId + bindingVersion`，必须使用创建时冻结的 binding；历史 Card 缺失 binding 时，才允许进入受控 legacy fallback，按请求时生效的 `tenant + environment + capability` 唯一 binding 解析，不猜测或回填历史版本；
5. Adapter 独占上游 URL、认证、mTLS、签名、Programme 字段、原始 DTO、状态码及错误翻译；
6. Registry/Resolver 未注册、重复注册、禁用、配置错误、环境不符或能力不支持时全部 fail-closed；
7. Idempotency-Key、FastLink Card ID、公共状态、金额、游标和错误码不随 Provider 改变；
8. PIN/CVV 等敏感值不得持久化或进入日志，响应必须 `no-store`；
9. Provider 成功但本地提交结果未知时不得自动换 Provider 重试；
10. Mock、UAT 与 Production 必须由环境策略和 binding 双重约束，不能仅靠 Adapter 自报。

## 2. Canonical 能力模型

```ts
export const CARD_PROVIDER_CAPABILITIES = [
  "CARD_CREATE_VIRTUAL",
  "CARD_CREATE_PHYSICAL",
  "CARD_READ",
  "CARD_ACTIVATE",
  "CARD_FREEZE",
  "CARD_UNFREEZE",
  "CARD_BALANCE_READ",
  "CARD_LIMITS_READ",
  "CARD_LIMITS_WRITE",
  "CARD_PIN_WRITE",
  "CARD_PIN_READ",
  "CARD_CVV_READ",
  "CARD_REPLACE",
  "CARD_RENEW",
  "CARD_TRANSACTIONS_READ",
  "CARD_WEBHOOK_NORMALIZE",
] as const;

export type CardProviderCapability =
  (typeof CARD_PROVIDER_CAPABILITIES)[number];
```

能力是 FastLink 领域能力，不使用任何供应商名称。Adapter 注册时声明静态支持集合；binding 可在该集合上进一步收窄，但不能扩张 Adapter 不支持的能力。

## 3. 核心类型与接口签名

以下 TypeScript 为设计签名，不是本轮运行时代码。

### 3.1 解析与执行上下文

```ts
export type CardRuntimeEnvironment =
  | "SANDBOX"
  | "TEST"
  | "UAT"
  | "PRODUCTION";

export type CardProviderScope = Readonly<{
  tenantId: string;
  environment: CardRuntimeEnvironment;
}>;

export type CardOperationContext = CardProviderScope & Readonly<{
  bindingId: string;
  bindingVersion: number;
  operationId: string;
  idempotencyKey?: string;
  traceId: string;
}>;

export type ResolveCardProviderRequest = CardProviderScope & Readonly<{
  capability: CardProviderCapability;
  resourceId?: string;
  resourceBinding?: Readonly<{
    bindingId: string;
    bindingVersion: number;
  }>;
  resolutionPolicy: "NEW_RESOURCE" | "BOUND_RESOURCE" | "LEGACY_UNBOUND_RESOURCE";
}>;

export type ResolvedCardProvider = Readonly<{
  bindingId: string;
  bindingVersion: number;
  capabilities: ReadonlySet<CardProviderCapability>;
  port: CanonicalCardProviderPort;
  resolutionSource: "FROZEN_BINDING" | "CURRENT_ACTIVE_LEGACY_FALLBACK";
  riskFlags: ReadonlySet<"LEGACY_UNBOUND" | "LEGACY_THREDD_VALIDATION_SET">;
}>;
```

`ResolvedCardProvider` 中不向 Controller 或公共 DTO暴露 Provider kind。Registry 可在内部审计记录中保存 Adapter key，但业务层只持有不可推断供应商的 binding identity。

### 3.2 Canonical Port

```ts
export interface CanonicalCardProviderPort {
  readonly capabilities: ReadonlySet<CardProviderCapability>;

  createCard(
    context: CardOperationContext,
    command: CreateProviderCardCommand,
  ): Promise<CanonicalProviderCard>;

  retrieveCard(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalProviderCard>;

  activateCard(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalProviderCard>;

  freezeCard(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalProviderCard>;

  unfreezeCard(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalProviderCard>;

  getBalance(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalCardBalance>;

  getLimits(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalCardLimits>;

  updateLimits(
    context: CardOperationContext,
    reference: ProviderCardReference,
    command: UpdateCardLimitsCommand,
  ): Promise<CanonicalCardLimits>;

  setPin(
    context: CardOperationContext,
    reference: ProviderCardReference,
    command: SetCardPinCommand,
  ): Promise<CardSecurityMutationReceipt>;

  retrievePin(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<EphemeralCardPin>;

  retrieveCvv(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<EphemeralCardCvv>;

  replaceCard(
    context: CardOperationContext,
    reference: ProviderCardReference,
    command: ReplaceCardCommand,
  ): Promise<CanonicalProviderCard>;

  observeReplacement(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalProviderCard | null>;

  renewCard(
    context: CardOperationContext,
    reference: ProviderCardReference,
    command: RenewCardCommand,
  ): Promise<CanonicalCardRenewal>;

  observeRenewal(
    context: CardOperationContext,
    reference: ProviderCardReference,
  ): Promise<CanonicalCardRenewal | null>;

  listTransactions(
    context: CardOperationContext,
    reference: ProviderCardReference,
    query: CardTransactionQuery,
  ): Promise<CanonicalCardTransactionPage>;

  normalizeWebhook(
    context: CardProviderScope & Readonly<{
      bindingId: string;
      bindingVersion: number;
      traceId: string;
    }>,
    request: ProviderWebhookRequest,
  ): Promise<CanonicalCardEvent>;
}
```

### 3.3 Resolver 与 Registry

```ts
export interface CanonicalCardProviderResolver {
  resolve(
    request: ResolveCardProviderRequest,
  ): Promise<ResolvedCardProvider>;
}

export type CardProviderAdapterKey = string & {
  readonly __cardProviderAdapterKey: unique symbol;
};

export type CardProviderAdapterRegistration = Readonly<{
  adapterKey: CardProviderAdapterKey;
  capabilities: ReadonlySet<CardProviderCapability>;
  supportedEnvironments: ReadonlySet<CardRuntimeEnvironment>;
  port: CanonicalCardProviderPort;
}>;

export interface CanonicalCardProviderRegistry {
  register(registration: CardProviderAdapterRegistration): void;
  get(adapterKey: CardProviderAdapterKey): CardProviderAdapterRegistration;
}
```

Registry 的 Adapter key 是内部配置标识，不进入 canonical业务请求/响应。生产实现应在启动期完成注册并冻结，重复 key 必须启动失败；不得在普通请求中动态覆盖注册。

## 4. Canonical DTO

### 4.1 Provider 内部引用

```ts
export type ProviderCardReference = Readonly<{
  externalCardRef: string;
}>;
```

该引用只存在于 Adapter 边界和加密/受控持久化字段，不进入租户 API。公共 API 始终使用 FastLink `cardId`。

### 4.2 创建命令

```ts
export type CanonicalCardType = "VIRTUAL" | "PHYSICAL";

export type CreateProviderCardCommand = Readonly<{
  type: CanonicalCardType;
  customerReference: string;
  productTemplateId: string;
  assetId: string;
  currency: string;
  alias?: string;
  cardholder: Readonly<{
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    nameOnCard?: string;
  }>;
  deliveryAddress?: Readonly<{
    line1: string;
    line2?: string;
    city: string;
    region?: string;
    postalCode: string;
    countryCode: string;
  }>;
}>;
```

`productTemplateId` 是 FastLink 产品 ID。Programme/Card Product 数字或代码由 Adapter binding 映射，不进入公共请求。Application Service 必须在调用 Port 前重新读取可信 Customer/Card Product 数据，不能直接转发宽泛 `Record<string, unknown>`。

### 4.3 Provider 归一化 Card

```ts
export type CanonicalCardStatus =
  | "PENDING"
  | "ACTIVE"
  | "FROZEN"
  | "CLOSED"
  | "FAILED";

export type CanonicalProviderCard = Readonly<{
  externalCardRef: string;
  status: CanonicalCardStatus;
  type: CanonicalCardType;
  currency: string;
  maskedPan?: string;
  last4?: string;
  expiryMonth?: number;
  expiryYear?: number;
  providerOperationRef?: string;
}>;
```

此 DTO 是 Adapter 到 Application Service 的内部结果，不等同于租户响应。不得包含任意 `providerPayload`。

### 4.4 余额、限额与安全材料

```ts
export type CanonicalCardBalance = Readonly<{
  availableBalanceMinor: string;
  currentBalanceMinor: string;
  pendingAmountMinor: string;
  currency: string;
  observedAt: string;
  providerOperationRef?: string;
}>;

export type CanonicalCardLimits = Readonly<{
  singleTransactionMinor: string | null;
  dailySpendMinor: string | null;
  monthlySpendMinor: string | null;
  dailyAtmMinor: string | null;
  observedAt: string;
  providerOperationRef?: string;
}>;

export type UpdateCardLimitsCommand = Readonly<{
  singleTransactionMinor?: string;
  dailySpendMinor?: string;
  monthlySpendMinor?: string;
  dailyAtmMinor?: string;
}>;

export type SetCardPinCommand = Readonly<{ pin: string }>;

export type CardSecurityMutationReceipt = Readonly<{
  completedAt: string;
  providerOperationRef?: string;
}>;

export type EphemeralCardPin = Readonly<{
  value: string;
  expiresAt: string;
}>;

export type EphemeralCardCvv = Readonly<{
  value: string;
  expiresAt: string;
}>;
```

金额统一为 canonical 十进制整数字符串，避免 `bigint` 与 JSON 不兼容。PIN/CVV DTO 的 `value` 必须被日志脱敏器按类型拒绝记录，且 Controller 必须设置 `Cache-Control: no-store`。

### 4.5 替换与续卡

```ts
export type ReplaceCardCommand = Readonly<{
  reason: "LOST" | "STOLEN" | "DAMAGED" | "OTHER";
  moveBalance: boolean;
  moveLimitAccumulators: boolean;
  moveChildCards: boolean;
  moveExpiryDate: boolean;
  requestedExpiryDate?: string;
}>;

export type RenewCardCommand = Readonly<{
  step?: "RENEW" | "MIGRATE";
}>;

export type CanonicalCardRenewal = Readonly<{
  expiryMonth: number;
  expiryYear: number;
  providerOperationRef?: string;
}>;
```

自由文本等供应商可选字段不进入 canonical 公共命令；如业务确有合法需求，应先成为明确的 FastLink 领域字段，再由 Adapter 映射。

### 4.6 交易查询

```ts
export type CanonicalCardTransactionStatus =
  | "AUTHORIZED"
  | "DECLINED"
  | "CLEARED"
  | "SETTLED"
  | "REVERSED"
  | "REFUNDED";

export type CardTransactionQuery = Readonly<{
  status?: CanonicalCardTransactionStatus;
  from?: string;
  to?: string;
  limit: number;
  cursor?: string;
}>;

export type CanonicalCardTransaction = Readonly<{
  externalTransactionRef: string;
  status: CanonicalCardTransactionStatus;
  amountMinor: string;
  authorizedAmountMinor: string;
  clearedAmountMinor: string;
  settledAmountMinor: string;
  reversedAmountMinor: string;
  refundedAmountMinor: string;
  currency: string;
  merchantName: string | null;
  merchantCategory: string | null;
  occurredAt: string;
  providerOperationRef?: string;
}>;

export type CanonicalCardTransactionPage = Readonly<{
  items: readonly CanonicalCardTransaction[];
  nextCursor: string | null;
}>;
```

`externalTransactionRef` 只供内部持久化去重。Application Service 在公共响应中转换为 FastLink transaction ID。

### 4.7 Webhook

```ts
export type ProviderWebhookRequest = Readonly<{
  headers: Readonly<Record<string, string>>;
  rawBody: Uint8Array;
  receivedAt: string;
}>;

export type CanonicalCardEvent = Readonly<{
  externalEventRef: string;
  type:
    | "CARD_CREATED"
    | "CARD_ACTIVATED"
    | "CARD_FROZEN"
    | "CARD_UNFROZEN"
    | "CARD_CLOSED"
    | "TRANSACTION_AUTHORIZED"
    | "TRANSACTION_DECLINED"
    | "TRANSACTION_CLEARED"
    | "TRANSACTION_SETTLED"
    | "TRANSACTION_REVERSED"
    | "TRANSACTION_REFUNDED";
  externalCardRef?: string;
  externalTransactionRef?: string;
  occurredAt: string;
  semanticPayload: Readonly<Record<string, string | number | boolean | null>>;
  evidenceFingerprint: string;
}>;
```

原始 body 只在 Adapter 验签所需的短生命周期内使用。canonical event 不携带原始 payload，业务处理器不解析 Provider-specific 字段。

## 5. Resolver 设计

### 5.1 建议 binding 模型

```ts
export type TenantCardProviderBinding = Readonly<{
  id: string;
  version: number;
  tenantId: string;
  environment: CardRuntimeEnvironment;
  adapterKey: CardProviderAdapterKey;
  status: "DRAFT" | "ACTIVE" | "DRAINING" | "DISABLED";
  capabilities: ReadonlySet<CardProviderCapability>;
  configRef: string;
  secretRef: string;
  effectiveAt: string;
  retiredAt?: string;
}>;
```

只保存 Secret reference，不保存 Secret 值。`configRef` 指向非敏感或受控配置版本；Adapter 加载配置并完成自身 schema 校验。

### 5.2 新资源解析规则

对创建新卡等尚无资源 binding 的请求：

1. 从认证上下文取得 tenant 和 environment；
2. 查询该 tenant/environment 下状态为 ACTIVE 的 Card binding；
3. 筛选 binding 声明的 capability；
4. 从 Registry 取得唯一 Adapter registration；
5. 校验 Adapter 支持 environment 和 capability；
6. 校验 binding/config/secret readiness；
7. 返回冻结的 `bindingId + version + port`；
8. 创建成功时把 binding identity 与 Card 一并原子持久化。

同一 tenant/environment/capability 出现零个或多个 ACTIVE binding 都必须失败。Resolver 不按注册顺序、默认 Provider 或健康状态自动选择替代供应商。

### 5.3 已绑定资源解析规则

对读取、状态、余额、PIN/CVV、替换、续卡和交易：

1. 先按 FastLink `cardId + tenantId + environment` 读取 Card；
2. 使用 Card 创建时保存的 `bindingId + bindingVersion`；
3. 校验 binding 仍允许历史资源操作；DRAINING 可允许读、回调和受控生命周期操作；
4. 校验请求 capability；
5. 解析原 Adapter，不得改用当前 ACTIVE 的新 binding；
6. binding/version 有值但记录损坏、版本不存在或不匹配时进入人工恢复；不得把“损坏 binding”降级为 legacy fallback。

### 5.4 历史无 binding 资源兼容规则

取证确认 DEV 共 156 张存量 Card，Schema 不存在 `bindingId` / `bindingVersion`；其中 20 张 `provider=THREDD`。没有可信部署审计锚点，禁止依据 Provider 字段、创建月份或当时可能的 `THREDD_MODE` 批量推断版本。

legacy fallback 仅适用于“Card 从未具备 binding 字段”的已登记历史资源，规则如下：

1. Application Service 先用 `cardId + tenantId + environment` 读取 Card，并确认租户隔离；
2. 明确区分三种状态：完整 frozen binding、历史无 binding、binding 损坏。只有第二种可 fallback；
3. 以可信认证上下文中的 `tenant + environment` 和本次 capability 查询当前唯一 ACTIVE binding；
4. 零个或多个候选、环境不匹配、capability 缺失、Adapter/config/secret 未就绪时一律 fail-closed；
5. 不使用 Card 的 `provider` 字段决定 Adapter，不按 Registry 顺序选择，也不跨 Provider 自动重试；
6. 返回 `resolutionSource=CURRENT_ACTIVE_LEGACY_FALLBACK` 并记录 `LEGACY_UNBOUND` 风险标记；`provider=THREDD` 的 20 张 Card 额外标记 `LEGACY_THREDD_VALIDATION_SET`；
7. 风险标记只进入受控审计/指标，不进入租户 API，也不得包含外部 Card reference；
8. fallback 是有期限的兼容策略，不产生伪造的历史 binding；未来如需把成功解析结果固化为 binding，必须另行完成数据迁移设计和授权；
9. Provider outcome unknown 时仍绑定本次解析出的同一 binding 进行观察/对账，不允许下一次重试重新解析到不同 Adapter；
10. 租户当前 binding 发生切换时，无 binding 历史卡可能改变解析目标，这是裁决接受的兼容风险，必须由灰度、风险集回归和回滚闸门约束。

建议将一次请求内的解析结果固化进 operation context；mutation 建立 operation 后，该 operation 的后续重试/观察必须复用相同 `bindingId + bindingVersion`，避免请求执行中途配置切换。

### 5.5 Fail-closed 与 legacy fallback 矩阵

| 情况 | Canonical 错误 | 行为 |
|---|---|---|
| 无 tenant binding | `CARD_PROVIDER_BINDING_NOT_FOUND` | 503；零 Provider 调用 |
| 多个 ACTIVE binding | `CARD_PROVIDER_BINDING_AMBIGUOUS` | 503；零 Provider 调用并告警 |
| environment 不匹配 | `CARD_PROVIDER_ENVIRONMENT_MISMATCH` | 403/503，按调用边界映射；零 Provider 调用 |
| binding disabled | `CARD_PROVIDER_DISABLED` | 503；零 Provider 调用 |
| capability 未配置 | `CARD_PROVIDER_CAPABILITY_UNAVAILABLE` | 503；零 Provider 调用 |
| Adapter 未注册/重复 | `CARD_PROVIDER_ADAPTER_UNAVAILABLE` | 启动或 readiness 失败；请求零调用 |
| 配置/Secret reference 不完整 | `CARD_PROVIDER_CONFIGURATION_INVALID` | 503；不解析或输出 Secret 值 |
| 历史 Card 从未具备 binding identity | 无错误；受控 fallback | 按当前唯一 ACTIVE binding 解析并增加风险标记 |
| Card binding 部分缺失/损坏 | `CARD_PROVIDER_RESOURCE_BINDING_MISSING` | 409/503；人工恢复，禁止 fallback |
| legacy fallback 无唯一候选 | `CARD_PROVIDER_BINDING_NOT_FOUND` / `AMBIGUOUS` | 503；零 Provider 调用 |
| Provider outcome unknown | `CARD_PROVIDER_OUTCOME_UNKNOWN` | 不跨 Adapter 重试；依原 binding 观察/对账 |

## 6. 统一错误 Taxonomy

```ts
export type CanonicalCardProviderErrorCode =
  | "CARD_PROVIDER_BINDING_NOT_FOUND"
  | "CARD_PROVIDER_BINDING_AMBIGUOUS"
  | "CARD_PROVIDER_DISABLED"
  | "CARD_PROVIDER_ENVIRONMENT_MISMATCH"
  | "CARD_PROVIDER_CAPABILITY_UNAVAILABLE"
  | "CARD_PROVIDER_ADAPTER_UNAVAILABLE"
  | "CARD_PROVIDER_CONFIGURATION_INVALID"
  | "CARD_PROVIDER_RESOURCE_BINDING_MISSING"
  | "CARD_PROVIDER_AUTHENTICATION_FAILED"
  | "CARD_PROVIDER_FORBIDDEN"
  | "CARD_PROVIDER_NOT_FOUND"
  | "CARD_PROVIDER_CONFLICT"
  | "CARD_PROVIDER_RATE_LIMITED"
  | "CARD_PROVIDER_TIMEOUT"
  | "CARD_PROVIDER_TRANSPORT_FAILED"
  | "CARD_PROVIDER_RESPONSE_INVALID"
  | "CARD_PROVIDER_OPERATION_UNSUPPORTED"
  | "CARD_PROVIDER_OUTCOME_UNKNOWN"
  | "CARD_PROVIDER_INTERNAL_FAILURE";

export class CanonicalCardProviderError extends Error {
  readonly retryable: boolean;
  readonly outcome: "NOT_SENT" | "REJECTED" | "UNKNOWN";
  readonly safeDetails?: Readonly<Record<string, string | number | boolean>>;
}
```

### 6.1 映射原则

- Adapter 将上游 HTTP、OAuth、TLS、Programme 状态及原始错误映射为 canonical error；
- `safeDetails` 不含 Provider 名、URL、Token、证书内容、外部 ID、原始 body 或 PII；
- Provider identity、上游 code、correlation ID 进入受控内部 trace/audit，不进入 end-user 响应；
- 只有 `outcome=NOT_SENT` 且操作策略允许时才可在同一 binding 内重试；
- `outcome=UNKNOWN` 必须依同一 binding 和 Idempotency-Key 观察/对账；
- Resolver 错误绝不调用 Adapter；
- Application Service 继续负责业务 400/401/403/404/409，Adapter 不决定租户权限。

### 6.2 原三套错误映射

| 原链路 | 原行为 | canonical 映射 |
|---|---|---|
| A | operation-specific contract errors、runtime mismatch、Unavailable 文案 | Resolver/contract/timeout/response-invalid/outcome-unknown |
| B | Nest ServiceUnavailable、Thredd HTTP errors、业务 Conflict | Adapter 错误归一化；业务 Conflict 保留在 Application Service |
| C | `THREDD_SANDBOX_UNAVAILABLE`、`CARD_PROVIDER_UNAVAILABLE` | binding/adapter/capability/configuration 类错误 |
| Transaction Port | `LIVE_SCHEMA_UNAVAILABLE` 等 reason | capability unavailable 或 adapter unavailable；不保留独立 taxonomy |

## 7. `CardTransactionProvider` 纳入方案

交易查询作为 `CARD_TRANSACTIONS_READ` capability，方法为 `CanonicalCardProviderPort.listTransactions()`。

设计规则：

1. 不再通过独立全局 `CARD_TRANSACTION_PROVIDER_MODE` 选择；
2. 对已有 Card 使用其冻结的 binding；
3. Adapter 可从上游 feed 读取，也可通过同一 binding 注册的 persisted projection 实现，但选择必须是 binding 配置的一部分；
4. 上游 cursor 不直接暴露；Adapter 返回内部 continuation，Application Service 签发绑定 tenant/card/filter/page-size 的 FastLink opaque cursor；
5. 外部 transaction reference 仅用于去重和对账，租户响应只返回 FastLink transaction ID；
6. Live schema 未冻结时 capability 不激活，而不是设置一个看似 Live 的全局 mode；
7. Webhook 写入的交易投影与主动查询必须共享 canonical status/amount validation 和幂等键。

## 8. 租户统一 API 契约

### 8.1 保留的 canonical 路径

终端 API 以现有 `/api/v1/cards` 语义为基础：

- `/api/v1/cards`
- `/api/v1/cards/:cardId`
- `/api/v1/cards/:cardId/balance`
- `/api/v1/cards/:cardId/limits`
- `/api/v1/cards/:cardId/transactions`
- `/api/v1/cards/:cardId/activate|freeze|unfreeze|replace|renew`

tenant/customer/environment 继续只从可信 Session 派生。请求不得包含 Provider、Programme、外部 Card ID 或 Adapter 配置。

### 8.2 公共 Card 响应

```ts
export type PublicCardDto = Readonly<{
  cardId: string;
  type: CanonicalCardType;
  status: CanonicalCardStatus;
  last4: string | null;
  expiryMonth: number | null;
  expiryYear: number | null;
  assetId: string;
  currency: string;
  alias: string | null;
  createdAt: string;
  capabilities: Readonly<{
    activate: boolean;
    freeze: boolean;
    unfreeze: boolean;
    replace: boolean;
    renew: boolean;
    updateLimits: boolean;
    viewPin: boolean;
    viewCvv: boolean;
    listTransactions: boolean;
  }>;
}>;
```

公共响应明确不包含：

- `provider` / `providerType` / Adapter key；
- `providerPublicToken` / `externalCardRef`；
- 外部 Transaction/Event ID；
- Programme/Card Product 上游编号；
- 原始 Provider 状态、错误或 payload；
- bindingId、Secret reference、API URL。

Admin 审计接口可在单独权限下展示 binding identity、Provider kind 和脱敏上游 reference；不得复用 end-user DTO 添加可选 Provider 字段。

## 9. 链路 B 调用方迁移路径

本节只说明迁移设计，不执行代码变更或安排排期。

### 9.0 迁移证据与总策略

Railway DEV/TEST 最近 60 天 HTTP 日志存在有效样本，但管理端 Cards、历史 `/api/cards` 与 Wallet funding snapshot 三类路由均为 0 次调用。风险从“流量未知”降级为“近 60 天无活跃流量”，但不足以直接删除链路 B。

三类调用方统一采用以下迁移状态机：

`LEGACY_ONLY -> DUAL_RUN_SHADOW -> CANONICAL_CANARY -> CANONICAL_PRIMARY -> OBSERVATION -> RETIRE_ELIGIBLE`

- `LEGACY_ONLY`：原链路 B 保持唯一执行路径；
- `DUAL_RUN_SHADOW`：canonical 仅做解析和无副作用比较，不对 Provider 执行 mutation；只读调用可并行读取但不得覆盖原响应；
- `CANONICAL_CANARY`：按租户、环境、能力和路由白名单灰度，禁止按随机请求跨租户切分；
- `CANONICAL_PRIMARY`：canonical 返回主响应，旧链路仅作为明确可控的回滚目标，不自动双写 mutation；
- `OBSERVATION`：停止向旧链路分配新流量，持续观察错误率、fallback 命中、outcome unknown、账务差异和入口日志；
- `RETIRE_ELIGIBLE`：满足退出条件后才可另行申请删除，不能由观察期自动触发。

全局回滚原则：回滚只能在同一 Card/operation 的 binding 安全条件满足时进行；Provider 已接收或结果未知的 mutation 不得切到另一 Adapter 重放。回滚开关按调用方和 capability 分离，不能是全局 `THREDD` 开关。

### 9.1 管理端 `/api/admin/tenants/:tenantId/cards`

迁移方式：

1. 保留现有 Admin route 和权限语义；
2. Controller 改为调用与 end-user 共用的 canonical Card Application Service；
3. Admin 身份只决定 scope/permission，不决定 Provider；
4. Service 通过 Resolver 使用 tenant/environment/capability 或 Card 固有 binding；
5. Admin snapshot 等纯持久化读取不要求 Provider capability；显式 refresh 才调用 Port；
6. PIN/CVV 使用独立高权限 policy 和 `no-store`，但仍走同一 Card binding。
7. 先迁移纯本地 snapshot/read，再灰度 Provider read，最后迁移 mutation；每类 capability 独立放量；
8. shadow 阶段比较 canonical DTO、状态码和错误 taxonomy，只记录去标识化差异计数；
9. canary 以明确租户 allowlist 开启，20 张 THREDD 历史卡优先纳入回归但不输出卡片明细。

风险点：

- 现有 Admin Card 数据可能缺 bindingId/version；
- 当前部分方法仅用 tenantId/cardId，迁移时必须补齐可信 environment；
- Snapshot 与 live refresh 语义需要分开，避免迁移后无意增加外部调用；
- 原接口状态码和响应字段兼容性需要冻结测试。

回滚触发：租户越界风险、binding 解析不唯一、PIN/CVV 控制失效、mutation outcome unknown 上升或响应契约不兼容时立即关闭该 capability 的 canonical canary；已发送 mutation 进入同 binding 对账，不回放旧链路。

### 9.2 历史兼容 `/api/cards`

迁移方式：

1. 以“近 60 天 DEV/TEST 无活跃流量”为当前访问基线，同时保留对更早历史和其他入口日志的证据限制；
2. 路由暂时保留，内部转换为 canonical command/query；
3. tenantId 必须与可信 Admin scope 校验，不能仅信任 body/query；
4. 通过同一 Application Service/Resolver 执行；
5. 适配层将旧请求/响应映射到稳定兼容契约，不直接调用旧 CardService；
6. 完成客户端迁移后再单独裁决删除，不能在 Port 落地时同步移除。
7. shadow 阶段对任何重新出现的调用建立匿名计数、调用来源类别和响应兼容性指标；
8. canary 只对已确认调用方 allowlist 开启，未知调用方继续走旧链路并触发告警；
9. 进入观察期后旧路由仍保留兼容响应或明确 sunset 响应，具体策略需 API 治理裁决。

风险点：

- 旧 DTO 含 `cardProduct`、宽泛 cardHolder/deliveryAddress 和 body idempotencyKey；
- 多种 create/freeze/unfreeze/balance 路由并存；
- 调用方身份和 tenantId 来源与终端 API 不同；
- 兼容映射可能无法无损表达新的 capability unavailable 与 outcome unknown。

下线条件：连续观察期零未知调用方、所有已知客户端完成迁移、canonical 错误映射验收通过、回滚演练完成，并取得单独删除授权。任一未知流量重现即退出 `RETIRE_ELIGIBLE`。

### 9.3 `WalletService.cardFundingSnapshot`

迁移方式：

1. 明确 snapshot 是只读 persisted snapshot 还是实时 Provider balance；
2. 若只读本地快照，直接依赖 Card repository/read model，不经过 Provider Port；
3. 若要求实时余额，使用 canonical Application Service 的显式 refresh/query，用 Card 固有 binding 解析 `CARD_BALANCE_READ`；
4. 保持 Trial Balance、Treasury 与 Card balance 的一致快照语义，不在 `Promise.all` 中引入不受控外部 side effect；
5. 外部失败不得污染或覆盖既有本地余额。
6. 第一阶段保持 persisted snapshot 为主响应，仅影子比较 canonical balance；
7. 若业务裁决需要实时 refresh，以租户 allowlist 和 `CARD_BALANCE_READ` capability 灰度，不与 ledger/treasury mutation 混合；
8. 回滚时恢复本地 snapshot 主读路径，禁止因 Provider read 失败清空或降写余额。

风险点：

- 当前 `Promise.all` 同时执行 ledger、treasury 与可能的 Provider balance，时间点并不天然一致；
- 迁移到 tenant Resolver 后需要可信 environment 与 Card binding；
- 实时 Provider 延迟/超时可能改变现有 endpoint SLA；
- “读余额并持久化”不是纯查询，必须明确审计和失败语义。

观察指标：端点延迟、Provider timeout、快照新鲜度、ledger/treasury/card balance 差异、legacy fallback 命中率。任一一致性指标越界即回滚该 read capability。

### 9.4 观察期与退出闸门

观察期时长不在本设计中擅自指定，由 API 治理和运维根据日志保留窗口裁决；但必须完整覆盖约定周期且满足：

- DEV/TEST 无未知调用方重新出现；
- canonical 与旧契约的成功率、状态码和 DTO 差异在批准阈值内；
- 20 张 THREDD 高风险历史卡的适用 capability 全部回归；
- 无跨租户、跨环境、跨 Adapter 路由；
- mutation outcome unknown 全部可按同 binding 对账；
- 回滚演练留有可审计证据；
- 下线动作取得独立授权。

## 10. 原三套结构到 canonical 的映射

| 能力/结构 | 链路 A | 链路 B | 链路 C | Canonical 处理 |
|---|---|---|---|---|
| 终端状态机/幂等 | 保留基础 | 迁移兼容行为 | 无 | 由唯一 Application Service 负责 |
| 严格公共 DTO | 保留基础 | 映射后兼容 | 配置 DTO 单独保留 Admin | Public 与 Provider DTO 分离 |
| 真实 Thredd HTTP/OAuth/mTLS | 无 | 保留 Adapter 能力 | Skeleton 删除出执行图 | 由注册 Adapter 实现 Port |
| PIN/CVV | 无 | 纳入 | 无 | capability 控制 |
| Limits/恢复观察 | 有 | 部分无 | 无 | 纳入 Port |
| Transactions | 独立子 Port | 本地读取 | 有签名无调用 | 纳入 `CARD_TRANSACTIONS_READ` |
| Webhook normalize | 外置 | Thredd module 外置 | 有签名无调用 | 纳入 `CARD_WEBHOOK_NORMALIZE` |
| tenant/environment Resolver | 无 | 无 | 保留设计基础 | 扩展到 capability + resource binding |
| readiness | 模块级 | Thredd health | binding readiness | 分为 Adapter registration、binding、capability 三层 |

## 11. 分阶段迁移方案

### 阶段 0 — 证据冻结

- 冻结 A/B/C 路由、客户端、测试、运行日志和现有 Card provider 字段语义；
- 采信取证事实：156 张 Card 全量无 binding，20 张为 THREDD 风险验证集；
- 采信 B 三类调用方“近 60 天 DEV/TEST 无活跃流量”，同时保留证据窗口限制；
- 统一 DEV 双维度口径：真实链路治理禁用，内部实现运行 MOCK。

### 阶段 1 — 仅增加抽象与双写身份

- 引入 canonical types、Registry、Resolver 和 conformance contract；
- 不切换任何现有路由；
- 新 Card 原子写入 bindingId/version；历史 Card 使用受控 legacy fallback，禁止猜测或批量回填；
- 增加 `LEGACY_UNBOUND` 风险指标与 20 张 THREDD 高风险验证集的去标识化回归机制。

### 阶段 2 — Adapter 桥接

- 用桥接 Adapter 包装链路 A Mock 与链路 B Thredd 能力；
- 让 conformance tests 证明两者返回同一 canonical DTO/error；
- 将 Transaction 与 Webhook 归入相同 binding/capability。

### 阶段 3 — 影子解析与调用方迁移

- Resolver 影子计算但不改变实际执行，比较 frozen binding 或 legacy fallback 结果；
- 先迁移只读 Admin snapshot，再迁移 Wallet snapshot；
- 迁移 Admin mutation；
- 最后迁移历史兼容 API；全部调用方遵循双轨、租户级灰度、观察期和 capability 级回滚。

### 阶段 4 — `/api/v1/cards` 接入真实 Adapter

- 在独立 UAT 环境按租户启用 binding；
- 逐 capability 开启，不做全量隐式切换；
- 保存 OAuth/mTLS、业务、Webhook、账务与回滚证据。

### 阶段 5 — 收敛旧链路

- 只有在零流量证据、调用方迁移、数据 binding 回填和回滚演练完成后，才另行裁决删除 B/C 重复结构；
- 本设计不授权任何删除。

## 12. 公开问题清单

1. **现有 Card provider identity 不可靠：** 链路 A 固定写 `THREDD`，链路 B 用 `providerPayload` 推断，无法直接等同于真实 Adapter binding。
2. **legacy fallback 的固化终态未定：** 当前裁决允许按现行 binding 动态解析，但未来是否、何时把成功解析结果固化需另行数据迁移设计。
3. **60 天证据窗口有限：** DEV/TEST 未观测到链路 B 流量，但更早历史和 Railway 之外入口是否存在调用仍需在下线裁决前确认。
4. **Wallet funding snapshot 语义不清：** 当前究竟要求本地快照还是实时 Provider refresh，需要业务裁决。
5. **交易真源未定：** 上游 transaction feed 与 Webhook 持久化 projection 哪个是读模型权威来源尚未冻结。
6. **Webhook ingress 选择规则未定：** 需确保 Provider/binding 从已登记 endpoint 或不可伪造标识解析，不能信任请求自报。
7. **Cardholder 模型差异：** 链路 B 的 Programme 字段与链路 A 的简化创建 DTO之间需要产品/KYC 数据映射，不应让终端补交 Provider 字段。
8. **Capability 粒度：** activate/freeze/unfreeze 是否合并为 status-write、PIN/CVV 是否按合规权限进一步拆分，需要安全评审。
9. **DRAINING 行为：** Provider 切换后旧卡允许哪些写操作，需要运营和合同确认。
10. **跨 Provider 换卡不可默认支持：** replacement/renewal 是否允许迁移发行商必须单独设计，默认限定原 binding。
11. **DEV 双维度状态已统一但 UAT 未解锁：** 治理状态为真实链路禁用，内部运行模式为 MOCK；官方凭据到位后仍须独立 UAT 授权。
12. **HTTP 状态映射：** Resolver 的 environment mismatch 对 end-user 与 Admin 应映射 403、404 还是 503，需要结合不泄漏策略统一。

## 13. 设计验收标准

进入实现阶段前，本设计至少应由架构、安全、Cards、Wallet 和运维负责人确认：

- Port 能力集合覆盖 A/B/C 与 Transaction 子 Port；
- Resolver 同时满足 tenant/environment/capability 和已有资源 binding 稳定性；
- 公共 API 不暴露 Provider；
- Adapter 错误能无损映射到 canonical outcome/retry 语义；
- B 的三个调用方均有可回滚迁移路径；
- 历史 Card fallback 严格区分“从未绑定”与“binding 损坏”，不依赖不可靠猜测或批量回填；
- 20 张 THREDD 历史卡完成 capability 级回归，且审计输出不含卡片明细；
- 链路 B 完成双轨、租户级灰度、观察期和 capability 级回滚演练；
- 验收材料同时报告 Provider 治理状态与内部运行模式，不再把 `DISABLED` 与 `MOCK` 视为同一枚举；
- PIN/CVV、Webhook、Secret reference 和 UAT/Production 环境边界通过安全评审。

## 14. Provider Mode 双维度口径规范

Provider 状态必须拆成两个互不替代的维度：

```ts
export type ProviderGovernanceGate =
  | "EXTERNAL_LIVE_DISABLED"
  | "UAT_AUTHORIZED"
  | "PRODUCTION_AUTHORIZED";

export type ProviderRuntimeMode =
  | "DISABLED"
  | "MOCK"
  | "UAT"
  | "LIVE";
```

- **治理闸门**回答“是否获得对真实外部 Provider 发起请求的组织授权”；它来自审批状态，不得由环境变量自行解锁；
- **运行模式**回答“当前 Adapter 执行哪种实现”；它来自受控运行配置，但必须受治理闸门约束；
- 有效执行条件为治理闸门、运行模式、environment、binding 和 capability 全部允许；任何一项不满足即 fail-closed；
- `MOCK` 不代表真实链路已启用，`THREDD_ENABLED` 缺失也不得推断 UAT 已授权；
- UAT/LIVE 模式与治理授权不匹配时，readiness 必须失败且不得发送 Provider 请求。

DEV 当前统一表述为：

> DEV 环境 Thredd 真实链路整体禁用（治理要求），内部实现默认运行 MOCK 模拟模式（开发状态）。

所有架构文档、环境基线、运行手册、验收报告和发布证据必须同时列出这两个维度。验收禁止只写“Thredd enabled/disabled”或只引用 `THREDD_MODE`；至少应包含治理裁决编号/状态、运行模式、部署 SHA、环境以及允许的 capability。本文不授权修改现有 DEV 配置，也不授权启动真实 UAT 链路。

## 15. 供应商兼容性校验 · Thredd

### 15.1 定位、来源与适用边界

本节是基于 Thredd 官方公开文档提炼的**设计参考约束**，用于验证 canonical Port 能否容纳该供应商公开呈现的核心业务模型，不是新的强制接口定义，也不改变第 2—14 节的 Port、Resolver、DTO、错误 taxonomy、迁移方案或治理规则。

公开资料显示：Thredd 提供 Cards API、Web Services、EHI 与 Webhooks 等不同集成面；Webhook 支持事件订阅、通知查询/重发和重复通知防护；交易处理覆盖授权、通知、冲正、清算/金融通知等不同阶段；卡操作使用公开令牌并存在换卡、续卡、激活、余额转移等组合流程。参考来源：

- [Thredd Documentation Portal](https://docs.thredd.com/)
- [Webhooks Product Sheet](https://docs.thredd.com/product_sheets/Webhooks_Product_Sheet.pdf)
- [Transaction Message Types](https://docs.thredd.com/introduction/Content/Processing/Transaction_Message_Types.htm)
- [Web Services Guide](https://docs.thredd.com/pdf/Web_Services_Guide_3.16.pdf)
- [Tokenisation Service Guide](https://docs.thredd.com/pdf/Tokenisation_Service_Guide_2.1.pdf)

公开材料只用于可容纳性检查。具体字段、枚举、批量结构、请求头、签名算法、重试策略、接口路径和已开通能力，必须在正式接入阶段以客户专属凭据包、版本化契约和获批环境为准。本节不授权凭据配置、网络接入或 Provider 调用。

### 15.2 异步事件模型约束

1. canonical 事件必须区分 `occurredAt`（Provider 侧事件生成/发生时间）与 `receivedAt`（FastLink 接收时间）；归并、去重和状态投影不得假设到达顺序等于发生顺序；
2. 幂等模型必须容纳 Provider 通知标识和事件指纹，允许同一通知因失败重发而重复到达；Provider 标识仅保留在受控内部边界，不进入租户响应；
3. Adapter 输入必须容纳一条通知携带一个或多个业务事件。若 Provider 以批量方式发送多张卡的状态变化，Adapter 负责拆分为 canonical event 序列后逐条分发；
4. 同一批次内每个事件独立校验、去重和落账，不能因单项业务失败重复处理已成功项；批次级验签失败则整批拒绝；
5. 金融事件分类必须支持授权、拒绝、清算/呈现、结算信息、冲正、退款及未来扩展，不将任何 Provider 事件编码固化为 canonical 枚举值；
6. 未识别但验签有效的事件不得静默映射为最近似状态；应进入受控的 unsupported/quarantine 路径，并保留不含敏感 payload 的诊断证据。

本节对“批量卡状态通知”的要求是兼容性容量约束：它确保 Port/Adapter 边界能够处理该形态，不代表公开资料已经冻结客户项目实际收到的批量 schema。

### 15.3 卡标识与操作模型约束

1. `ProviderCardReference.externalCardRef` 必须被视为不透明令牌；核心层不得推断其长度、字符集、顺序性、是否等同 PAN，或将其用于租户鉴权；
2. 所有 Provider 卡操作由 Adapter 使用不透明引用路由，租户侧仍只使用 FastLink `cardId`；公开令牌、PAN、上游 Card ID 均不得进入公共 DTO；
3. 换卡/续卡不得被建模为天然单原子动作。Application Service 必须能表达“创建或取得替换卡—观察状态—激活—余额或关联关系迁移—关闭/限制旧卡”的复合流程；
4. 复合操作的每一步必须具有独立 operation identity、幂等键、状态和补偿/对账语义；任何步骤 outcome unknown 时只能沿同一 binding 恢复，不跨 Adapter 重放；
5. `CanonicalCardStatus` 是稳定公共投影，不是 Provider 状态全集。Adapter 状态映射必须允许新增上游状态落入受控的 pending/restricted/unsupported 处理，而不是依赖穷举的 Provider 数值码；
6. 激活、冻结、解冻、作废、替换、续卡等状态流转继续受 FastLink 状态机约束；Provider 接受某个状态码不代表业务层允许该迁移。

### 15.4 Webhook 入口兼容性约束

1. 通用入口允许 Adapter 声明其所需的 Provider 标准请求头和原始请求体，并在读取/解析 JSON 前完成验签；
2. canonical ingress 不得把内部租户路由头、自定义签名头或固定签名算法定义为所有 Provider 的必填条件；
3. 入口路由只可依据已登记 endpoint、binding 元数据或其他不可由请求方任意伪造的上下文定位 Adapter；不得信任 body/header 自报的 tenant 或 Provider；
4. 验签、重放窗口校验和通知去重属于 Adapter/安全边界；业务解析层只接收已经验证并归一化的事件；
5. 不同 Adapter 可注入不同签名验证器、证书链或密钥引用；canonical Port 只表达验证结果和安全错误，不表达算法、Header 名或 Secret 值；
6. 入口必须支持 Provider 重试和主动重发造成的重复通知，成功处理返回的 transport acknowledgement 与业务处理结果解耦；
7. 客户专属文档到位前，不冻结具体签名头、算法、时间窗口或批量 schema；缺少经确认的验证配置时必须 fail-closed。

### 15.5 能力集边界约束

公开业务模型所需的核心范围已被现有 capability 集容纳：创建虚拟/实体卡、读取卡、激活、冻结/解冻、余额、限额、PIN/CVV、替换、续卡、交易读取和 Webhook 归一化。此次校验不要求修改第 2 节的核心能力枚举。

能力边界遵循以下规则：

1. 核心 capability 只表达 FastLink 稳定业务语义，不表达 Programme、接口版本、消息代码或供应商品牌；
2. Provider 专属增值能力不得向现有核心方法添加宽泛可选字段；应先经过产品与安全评审，再以独立扩展 capability 和独立、严格类型化命令注册；
3. 扩展 capability 不能绕过 tenant/environment/binding 解析、幂等、错误 taxonomy、审计和公共 DTO 去 Provider 化规则；
4. Adapter 可声明核心能力子集，不支持的能力由 Resolver 在调用前 fail-closed；不得用“通用执行”接口绕过能力检查；
5. Provider 新版本引入新事件或状态时，优先在 Adapter 映射层吸收；只有形成跨 Provider、稳定的 FastLink 领域语义后，才考虑提升为核心 capability。

### 15.6 可容纳性结论与后续验证点

当前 canonical 设计在抽象层能够容纳公开资料体现的事件重发/幂等、交易多阶段、不透明卡引用、复合换卡/续卡和可插拔 Webhook 验签需求，未发现要求把供应商专属字段写入核心接口的结构性冲突。

正式 UAT 前仍必须依据客户专属材料逐项冻结并验证：

- 实际 webhook 事件信封、Provider 事件时间和通知唯一标识；
- 单条/批量通知结构、最大批量、部分失败与重发语义；
- 标准请求头、签名算法、证书/密钥引用和重放窗口；
- 卡状态、交易子类型与 canonical taxonomy 的完整映射；
- 换卡、续卡、余额转移及旧卡状态变化的步骤和 outcome unknown 行为；
- 已开通 capability、环境限制、速率限制和版本退役策略。

上述验证属于后续正式契约对接，不得以本节公开文档校验结果替代。

## 16. 本轮边界

- 本文件仅为接口签名、类型定义和迁移设计。
- 未修改任何现有业务代码、测试、配置或环境变量。
- 未创建任何运行时 Provider、Resolver、Registry 或 Adapter 实现。
- 未部署、重启、访问外部服务或读取 Secret。
