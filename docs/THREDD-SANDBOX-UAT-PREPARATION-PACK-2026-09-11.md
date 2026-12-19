# Thredd 沙盒 UAT 接入前准备方案（纯非侵入性预备）

**日期：** 2026-09-11  
**状态：** PREPARATION PLAN ONLY  
**范围：** fastlink-prime-wallet（前端） + fastlik-backend（后端）  
**基线：**
- fastlink-prime-wallet: `origin/dev=33d70fa51bc33c3d9858d54f7ef71315fcfefabb`
- fastlik-backend: `origin/dev=f84e60acdfd1839b00603fdd1941e5a7d6102714`

**核心前提：**
三项闸门（Historical Card Binding / Legacy API Traffic / DEV Provider Mode）仍维持 **BLOCKED**，本文件不解锁任何闸门、不开外部调用，不写任何真实凭据/密钥，只做接入前准备。

---

## 一、Thredd Adapter 可插拔接入准备（代码侧骨架）

### 1.1 能力覆盖缺口清单（针对现有 Thredd Adapter）

以 `fastlik-backend` 的现有 `ThreddAdapter`（`src/modules/thredd/adapter/thredd.adapter.ts`）与链路能力口径对齐 canonical port，结论如下：

#### 已有覆盖
- `createVirtualCard` / `createPhysicalCard`
- `retrieveCard`
- `activateCard` / `freezeCard` / `unfreezeCard`
- `getCardBalance`
- `setCardPin` / `retrieveCardPin` / `retrieveCardCvv`
- `replaceCard` / `renewCard`
- `providerIdempotencyKey` 已有签名化哈希（v5 变体 UUID）
- 基本状态码映射与 provider 账目信息记录（`integrationLog.audit`）

#### 缺口 / 注意项（当前 adapter 不足）
- 未形成与三条链路统一 Resolver 的能力注册（仍为 `CARD_PROCESSOR_PROVIDER` 单入口 + 全局环境变量选择）
- `CardProviderGateway` / Phase2 能力未有真实 Thredd 客户端实现（仍为 Skeleton）
- `CardTransactionProvider`（独立交易子链路）在 UAT/PRODUCTION 模式下返回 `LIVE_SCHEMA_UNAVAILABLE`
- `normalizeWebhook` 仍在 `webhooks` 模块中与 provider 特化耦合（见 Section 4）
- `THREDD_MODE` 与 `FASTLINK_ENVIRONMENT` 的模式判断主要在 `thredd-adapter.module.ts` 与 `cards.module.ts` 两处，缺少 provider+tenant+capability registry

### 1.2 SPI 注册与硬编码点清单

#### SPI/DI 注册确认
- 后端存在 `CARD_PROCESSOR_PROVIDER` 注入点：`thredd-adapter.module.ts`
- 仅返回：
  - `mode=UAT|PRODUCTION -> ThreddAdapter`
  - `mode=MOCK + 允许开关 -> MockThreddAdapter`
  - 其余 -> `ServiceUnavailableException`（fail-closed）
- 管理端/兼容链路由 `CardService` 调用 `CARD_PROCESSOR_PROVIDER`，钱包端链路 `/api/v1/cards` 仍未接入该 Provider（`cards.module.ts` 仅在 SANDBOX/TEST+Allow Mock 下走 Mock）

#### 硬编码/非插拔点
- `CardsService`（钱包链路）中 `provider: "THREDD"` 与 `providerPayload` 推断的实际模式关系不一致
- 卡链路 B 选择器依赖全局 `THREDD_MODE`，未按租户选择器动态解析（`thredd-adapter.module.ts`）
- Webhook 接收 `@Post(":provider")` 当前要求 `provider === "thredd"`（`webhooks.controller.ts`）
- Webhook `tenant` 映射依赖环境变量 `THREDD_WEBHOOK_TENANT_MAP`（字符串映射）

### 1.3 DTO 与错误 taxonomy 对齐骨架（不落实现）

#### 1.3.1 统一 DTO 骨架（设计层）
- `CreateCommand`：虚拟/实体共用，建议显式包含 `customerReference/cardProduct/productTemplateId/currency/cardholder/address`，不在公共层保留 provider 原始参数。
- `CanonicalCard`：状态/余额/掩码号/失效时间，保留 `providerOperationRef` 内部字段，不透出对外可见供应商 ID。
- `CardSecurityPayload`：`pin/cvv` 仅作为短期一次性敏感返回，不落库、不可记录明文。
- `CardTransactionPage`：cursor + terminal status + provider trace id，不直接复用 provider 字段。

#### 1.3.2 错误 taxonomy（对齐建议）
保留现有 `ServiceUnavailableException` 与代码化异常模型，新增/对齐统一层错误码：
- `CARD_PROVIDER_UNAVAILABLE`
- `CARD_PROVIDER_SCHEMA_UNAVAILABLE`
- `THREDD_SANDBOX_UNAVAILABLE`
- `RUNTIME_ENVIRONMENT_MISMATCH`
- `RUNTIME_SCOPE_MISMATCH`
- `PROVIDER_IDEMPOTENCY_CONFLICT`
- `WEBHOOK_EVENT_DUPLICATE`
- `WEBHOOK_SIGNATURE_INVALID`
- `WEBHOOK_OUT_OF_WINDOW`
- `CARD_TRANSCATION_PROVIDER_UNAVAILABLE`

说明：所有错误码在设计层映射到统一运营语义（`BLOCKED`, `TRANSIENT`, `INVALID`, `CONFLICT`, `REPLAY`）；业务层禁止直接判断供应商名。

### 1.4 运行时特性对齐（记录）

- **幂等**：`idempotencyKey` 已在 Thredd/管理链路存在；钱包链路也具备请求幂等事件表（`CardLifecycleEvent`/`CardEvent`）。
- **熔断/回退**：当前可观测点主要是 providerUnavailable 的 fail-closed。建议接入层按 capability 退化为 503 + clear error code，不做 provider 自动切换。
- **fail-closed**：当前一致性较好，但历史 `binding` 缺口需要额外兼容规则（见 §五/六）。

---

## 二、凭据接收与离线校验预案

### 2.1 Thredd UAT 凭据交付清单（字段名级清点）

#### 认证相关
- `CLIENT_ID`, `KID`, `TOKEN_URL`, `SCOPE`  
- `SIGNING_PRIVATE_KEY`（或对应签名机制输入）
- `APP_ID` / `ORGANISATION_ID`（视官方模式）
- `SSA` / DCR 令牌（如适用）

#### 证书相关
- `mTLS_CERT`, `mTLS_KEY`
- `CA_CHAIN`（中间链）
- `PASS_PHRASE`
- `SHA256/FINGERPRINT`, `NotBefore/NotAfter`
- 私钥与证书配对方式与版本标识

#### 业务相关
- `PROGRAMME_ID / INSTITUTION_CODE`
- `CARD_PRODUCT / BIN`
- `REGION`
- `WEBSITE / CALLBACK_ALLOW_LIST`
- `PIN/CVV 权限策略`
- `状态码映射`

#### 回调相关
- webhook 标识头规范
- 签名算法与重放窗口
- 事件订阅范围（至少 103、112；含授权/清算/结算/冲正/退款）
- 事件签名来源 IP 约束

#### 治理相关
- Owner、接入负责人、审批流、吊销流程、轮换周期

### 2.2 离线校验流程（不触网）

1. 证书语法解析：格式、链完整性、有效期、过期阈值；
2. 公私钥配对校验：签名验证与验证；
3. 指纹与 CA 版本记录；
4. 与凭据清单逐项做“字段齐套”检查；
5. 与历史文档/合同模板一致性核对（Scope、Region、Programme、状态模型）；
6. 输出一份《离线校验报告》并绑定时间戳，仅存储 hash 与校验结论，不存储明文材料。

### 2.3 变量注入规范（只给流程，不执行）

- 凭据注入到 UAT 专属变量空间（Railway Variables 或 Secret Manager）；
- 统一使用 `BASE64` 或 `PATH` 三选一标准，不在代码与文档中持久化原文；
- 明确密钥最小权限：凭据读取仅限启动期/健康检查时的受限服务账户；
- 不落盘、不进 Git、不入日志（严格 redact）。

### 2.4 安全管理规则（设计级）

- 私钥/证书双生命周期、双人审批、紧急吊销脚本清单；
- 凭据更换后必须冻结旧流水，重放测试通过后再切流；
- 与 `providerOperation` 审计对齐保留配置版本（不保存原文，只保存 hash/时间/签发者）。

---

## 三、UAT 环境与部署配置预案

### 3.1 UAT 部署拓扑建议（文档化）

独立 UAT 环境（推荐）：
- 独立 Backend 服务实例（不复用 TEST/DEV）
- 独立 Supabase 数据库与 schema（避免测试污染）
- 独立域名与证书域策略
- 独立日志流与变量空间
- 独立前端构建与部署目标（供联调验证使用）

### 3.2 非敏感变量模板（示例）

```text
FASTLINK_ENVIRONMENT=UAT
THREDD_MODE=UAT
THREDD_BASE_URL=<non-secret>
THREDD_TOKEN_URL=<non-secret>
THREDD_X_REGION=<non-secret>
THREDD_CARD_PRODUCT=<non-secret>
ALLOW_..._MOCK=false
WEBHOOK_ENDPOINT_BASE=<non-secret>
THREDD_WEBHOOK_TENANT_MAP=<non-secret-json>
```

真实密钥与证书字段统一使用 `*_BASE64 / *_PATH` 模式，不记录值。

### 3.3 健康检查升级（只写结构）

建议将以下检查项升级为 UAT 可执行：
- `provider`：证书存在性、证书有效期、证书/私钥匹配；
- `auth`：OAuth endpoint 语法与域名允许列表（不发起外部请求的静默检查 + 后续真实连通检查）；
- `runtime`：`THREDD_MODE/UAT` 与 `FASTLINK_ENVIRONMENT/UAT` 一致性；
- `readiness`：配置齐套但结果返回 `BLOCKED` 时附带缺失项列表；
- `evidence`：`releaseSha`、`deploymentId`、`providerConfigVersion`。

### 3.4 部署与回滚预案

- 发布前：闸门状态冻结确认 + 文档内清单复核；
- 上线步骤：变量注入（只读）→ 部署 → 只读健康与 readiness 验证 → 干运行脚本；
- 观察窗口：至少 2-4 小时灰度；
- 回滚触发：验证报错率异常、签名失败率突增、Webhook 重放冲突率超阈值、余额不一致；
- 回滚动作：停用 UAT 入口、移除新配置、恢复原有 MOCK/DISABLED 框架（不影响生产）。

---

## 四、Webhook 接入准备

### 4.1 验签插件骨架

提出“`ThreddWebhookAuthPlugin` / `GenericWebhookAuthPlugin`”两类：
- `verify(notificationMeta, headers, body)`  
  - 解析 `eventId/time/tenantKey`  
  - 校验时间窗（可配置）  
  - 校验签名（HMAC / RSA 可插拔）  
- `normalizeReplayKey()`：按 `notificationId` / `payload hash` / `tenant/context` 生成 idempotency key（可区分事件类型）
- `exhaustDuplicate`：与现有 webhookEvent 去重一致，返回 `duplicate + hash比对结果`

### 4.2 统一入口路由策略

- 保持现有 `/webhooks/:provider` 入口，但在入口层按 registry 将 provider 映射为 plugin，不在 controller 中写死逻辑；
- `provider` 仅用于路由选择；路由层不包含供应商判定行为；
- tenant 映射从配置库（或安全 Vault 引用）替代纯环境变量；
- 产物：保持 `webhooks.controller.ts` 简化为“验签前置 + plugin 分发 + 结果入库”。

### 4.3 事件映射骨架（103/112）

- Event 103（卡状态）→ canonical status 映射：
  - `PENDING` / `ACTIVE` / `FROZEN` / `CLOSED`
  - 状态变迁合法性检查与无效变迁拒绝（复用现有 `isAllowedCardLifecycleTransition` 思路）
- Event 112（交易）→ 分事件子类型：
  - `authorization`（200/120）  
  - `financial`（0200/0220）
  - `reversal`（0400/0420）
  - 扩展保留位支持 `refund` / `chargeback` 以及清算最终性判定
- 事件归一化输出统一 `CanonicalWebhookEvent`，不保留 provider 原始 code 到公共 API

### 4.4 异常处理规则（简表）

- **重放**：同 `notificationId` + `canonical payload hash` 直接标记 duplicate；Payload 变更则告警并 `409`；
- **乱序**：按 providerOccurredAt 排序、按 eventType 进行状态机幂等应用；
- **过期**：超出窗口拒绝并落地错误码；
- **失败重试**：保留 backoff + 最大重试 + 死信；
- **签名失败**：拒绝接收，不持久化业务状态；
- **处理失败**：记录 `errorCode` 与 trace，不丢事件，不盲目丢弃。

---

## 五、UAT 联调验收预案

### 5.1 联调分步清单

1. 证书解析与签名离线核验通过（仅离线，不外调）
2. OAuth + token 代理连通验证（官方 sandbox/UAT 模式）
3. 只读探测：card product / query / balance（不触发资金变更）
4. 生命周期基础流：创建（虚拟）→ 查询 → 激活 → 冻结/解冻
5. 安全动作：PIN/CVV（仅限返回期）
6. 换卡/续卡流程与恢复窗口验证
7. 交易事件联动：Event 103 + 112，测试乱序、重复、重放
8. funding snapshot + 账务对账（wallet/trial balance）
9. 负向场景（超时、401、429、400 schema mismatch）与降级验证
10. 回归关闭：撤销/吊销模拟、故障恢复后回放

### 5.2 证据归档模板（字段级）

每个场景至少记录：
- `traceId / requestId`
- 路由、环境、时间戳、耗时
- `HTTP status` + 脱敏请求/响应
- 官方返回 `referenceId / operationId / transactionId`
- webhook `notificationId / replayKey / accepted|duplicate`
- `provider outcome` 与本地 `cardTransaction` 归档指纹
- 对账平衡摘要（trial balance、financial state、journal）

### 5.3 验收标准（建议）

- 能在 UAT 完成以下闭环：
  - `create`、`status`、`activate`、`freeze`、`unfreeze`
  - `balance`、`limits（如适用）`、`pin/cvv`
  - `replace`、`renew`
  - `transactions` 查询与 webhook 事件映射
- 无敏感信息入库，日志脱敏率 100%
- 同一事务 trace 在失败/重放场景下不会造成双计账
- 凭据变更、证书旋转、mock fallback 都有明确 runbook

### 5.4 风险清单（简）

- 历史 Card binding 缺口（无 `bindingId/bindingVersion`）对迁移路径的影响
- 供应商侧回调签名标准与自测模型兼容差异
- 状态码映射在重放/乱序下的回退行为
- 证书变更时钟偏差导致的签名窗口误差
- 流量切换窗口与钱包端/管理端双入口并存导致的可见性分叉

---

## 六、产出确认（闸门与就绪）

### 6.1 三个闸门状态（维持）
- Historical Card Binding：**BLOCKED**（依赖现有字段缺口与历史归属策略确认）
- Legacy API Traffic：**BLOCKED**（无当前完整外部流量日志采信，仅保留 code-level + 规则闭环）
- DEV Provider Mode：**BLOCKED**（文档口径与实际运行值仍需独立变量快照确认）

### 6.2 解锁前置条件（后续执行）
- 绑定模型：必须明确 `binding` 处理策略（含历史兼容降级）并形成回归验收清单；
- 真实流量：需补齐管理端/兼容 API 的可验证路由观测证据（按时间窗口）；
- DEV 供应链：单独读取当前变量并形成快照（仅枚举类字段和布尔值）；
- 交易子链路：`CARD_TRANSACTION_PROVIDER` 与 canonical transactions capability 的统一方案落地前，不能作为主验收入口。

### 6.3 就绪结论（“凭据到位即可启动联调”）

在**本文件范围内**完成的动作足以形成可执行就绪清单。若凭据按本方案入场，联调启动前预计需补齐：
- 凭据清点与离线验证（2 小时）
- 非敏感 UAT 环境变量与证书注入（0.5–1 天）
- webhook 插件化与事件映射骨架对齐（0.5–1 天）
- 统一 readiness 与证据归档模板落地（0.5 天）

但在当前三项闸门全部解除之前，UAT 正式联调**不应**推进。

---

## 附：本文件约束

- 本轮仅为预备方案与文档，不包含任何代码运行时修改、部署、配置注入、凭据接入、数据库写操作；
- 文档中的示例与字段用于结构说明，不包含真实敏感值；
- 所有变更动作仍需基于后续授权并与现有闸门流程联动。
