# Cards 三套 Provider 抽象与执行链路只读盘点

**盘点日期：** 2026-09-11  
**性质：** 只读代码路径核验；不重构、不合并、不调整配置、不运行部署  
**Backend 基线：** `origin/dev=f84e60acdfd1839b00603fdd1941e5a7d6102714`  
**Prime Wallet 基线：** `origin/dev=33d70fa51bc33c3d9858d54f7ef71315fcfefabb`

## 1. 结论摘要

Cards 领域确有三套独立抽象：

- **链路 A：终端用户 Cards** — `CardProvider`，承载 Prime Wallet 的 `/api/v1/cards`；当前只能选择 `MockCardProvider` 或 `UnavailableCardProvider`。
- **链路 B：管理端/兼容 Cards** — `CardProcessorProvider`，承载 `/api/cards`、`/api/admin/tenants/:tenantId/cards`，并被 Wallet funding snapshot 间接调用；可通过全局 `THREDD_MODE` 选择真实 `ThreddAdapter`、`MockThreddAdapter` 或 unavailable 实现。
- **链路 C：Phase2 租户 Card Provider Gateway** — `CardProviderGateway`，按 `tenantId + environment` 查询 `TenantCardProviderConfig`；当前公开的只有配置和 readiness API，所有卡业务方法均落到 `ThreddAdapterSkeleton` 或 unavailable，明确不发起外部调用。

三条链路都被 Backend 模块图装载，但“已装载”不等于“正在承载真实流量”。代码库中可以确认测试覆盖与历史设计说明，不能仅凭仓库证明当前 DEV/TEST 的请求量或最后调用时间。未发现本轮必须立即中断的生产配置异常；本次也未读取任何实际 Secret 值。

## 2. 全局入口与路由前缀

- Backend 在 [main.ts](/Users/ck/Downloads/fastlik-backend/src/main.ts:46) 设置全局前缀 `api`。
- [app.module.ts](/Users/ck/Downloads/fastlik-backend/src/app.module.ts:55) 同时装载 `CardsModule`、`CardServiceModule` 和 `Phase2OnchainModule`。
- `Phase2OnchainModule` 又装载 `Phase2CardProviderController`、`Phase2CardProviderService` 与 `CardProviderGatewayRegistry`：[phase2-onchain.module.ts](/Users/ck/Downloads/fastlik-backend/src/phase2/onchain/phase2-onchain.module.ts:14)。

因此三套链路在编译后的应用模块图中均可达；它们不是简单的未导入文件。

## 3. 完整调用关系图

```text
Prime Wallet
  src/lib/backend-api.ts
       |
       | GET/POST /api/v1/cards/*
       v
[链路 A] CardsController
       -> CardsService
       -> CARD_PROVIDER / CardProvider
       -> selectCardProvider(FASTLINK_ENVIRONMENT, THREDD_MODE,
                             ALLOW_*_PROVIDER_*)
          -> MockCardProvider          仅 SANDBOX/TEST + 显式允许
          -> UnavailableCardProvider   其他全部情况
       -> 不会到达真实 ThreddAdapter

Admin client / compatibility caller
       |
       | /api/cards/*
       v
[链路 B] CardsApiController -----------+
                                        |
Admin tenant route                      v
  /api/admin/tenants/:tenantId/cards/* -> CardService
                                        -> CARD_PROCESSOR_PROVIDER
WalletService.cardFundingSnapshot ------+  -> selectCardProcessor(THREDD_MODE)
                                             -> ThreddAdapter      UAT/PRODUCTION
                                             -> MockThreddAdapter  approved MOCK
                                             -> anonymous unavailable processor
                                             -> ThreddCardClient
                                             -> Thredd HTTP/OAuth/mTLS

Admin Phase2 configuration
       |
       | GET/PUT /api/v2/admin/tenants/:tenantId/card-provider
       | GET     /api/v2/admin/tenants/:tenantId/card-provider/readiness
       v
[链路 C] Phase2CardProviderController
       -> Phase2CardProviderService
       -> CardProviderGatewayRegistry.resolve(tenantId, environment)
       -> TenantCardProviderConfig
          -> THREDD: ThreddAdapterSkeleton
          -> missing/disabled/other: UnavailableCardProviderAdapter
       -> 仅 config/readiness 被 Service 调用
       -> create/get/freeze/unfreeze/balance/transactions/webhook 无业务调用方
       -> externalProviderCalled=false
```

### 3.1 附属的交易 Provider 子链路

链路 A 另有一个没有并入上述三套主 Port 的 `CardTransactionProvider`：

```text
GET /api/v1/cards/:id/transactions
  -> CardsService
  -> CARD_TRANSACTION_PROVIDER
  -> MockCardTransactionProvider / PersistedCardTransactionProvider
  -> Live/UAT/PRODUCTION: LIVE_SCHEMA_UNAVAILABLE
```

它是独立的交易查询 Port，不计作第四套完整 Card Provider，但进一步说明链路 A 的 Provider 能力被拆分选择。

## 4. 链路 A — `CardProvider`（Prime Wallet / End User）

### 4.1 代码位置与接口

| 角色 | 代码位置 | 摘要 |
|---|---|---|
| Port | [card-provider.ts](/Users/ck/Downloads/fastlik-backend/src/cards/providers/card-provider.ts:38) | `CardProvider`；创建虚拟/实体卡、余额、状态、限额、替换、续卡及相应观察方法 |
| DI/选择 | [cards.module.ts](/Users/ck/Downloads/fastlik-backend/src/cards/cards.module.ts:16) | `CARD_PROVIDER`；进程级环境变量选择 Mock 或 Unavailable |
| Application Service | [cards.service.ts](/Users/ck/Downloads/fastlik-backend/src/cards/cards.service.ts:120) | 终端 Card 状态机、幂等、恢复、持久化、租户/用户/环境隔离 |
| Controller | [cards.controller.ts](/Users/ck/Downloads/fastlik-backend/src/cards/cards.controller.ts:55) | `@Controller("v1/cards")`；Cookie Session、CSRF 与 Idempotency-Key 边界 |
| Mock Adapter | [mock-card.provider.ts](/Users/ck/Downloads/fastlik-backend/src/cards/providers/mock-card.provider.ts:7) | 确定性内存 Mock；只允许 SANDBOX/TEST |
| Unavailable Adapter | [unavailable-card.provider.ts](/Users/ck/Downloads/fastlik-backend/src/cards/providers/unavailable-card.provider.ts:5) | 所有 Provider 操作返回 503 |
| Transaction 子 Port | [card-transaction-provider.module.ts](/Users/ck/Downloads/fastlik-backend/src/cards/providers/card-transaction-provider.module.ts:34) | Mock/Persisted 可选；Live/UAT/PRODUCTION 返回 `LIVE_SCHEMA_UNAVAILABLE` |

### 4.2 调用方与路由

调用方是 Prime Wallet 和任何使用 end-user Session 的客户端。主要路由包括：

- `GET /api/v1/cards`
- `POST /api/v1/cards/virtual`
- `POST /api/v1/cards/physical`
- `GET /api/v1/cards/:id`
- `GET /api/v1/cards/:id/balance`
- `GET /api/v1/cards/:id/transactions`
- `GET /api/v1/cards/:id/transactions/:transactionId`
- `GET/POST /api/v1/cards/:id/limits`
- `POST /api/v1/cards/:id/activate`
- `POST /api/v1/cards/:id/freeze`
- `POST /api/v1/cards/:id/unfreeze`
- `POST /api/v1/cards/:id/replace`
- `POST /api/v1/cards/:id/renew`
- 以及 timeline、fees、products、opening quote、top-up 等本地能力。

Prime Wallet 对这些路由的直接引用位于 [backend-api.ts](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/src/lib/backend-api.ts:1007)、[backend-api.ts](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/src/lib/backend-api.ts:1347)、[backend-api.ts](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/src/lib/backend-api.ts:1485) 等处。

### 4.3 Provider 解析方式

`selectCardProvider()` 读取：

- `FASTLINK_ENVIRONMENT`
- `THREDD_MODE`
- `ALLOW_TEST_PROVIDER_STUB`
- `ALLOW_SANDBOX_PROVIDER_MOCK`

只有 `THREDD_MODE=MOCK` 且环境/显式开关匹配时返回 `MockCardProvider`；否则返回 `UnavailableCardProvider`。该链路没有 Registry、没有按租户解析，也没有真实 Thredd Adapter 注册。

`CardsService` 在创建 Card 时直接持久化 `provider: "THREDD"`：[cards.service.ts](/Users/ck/Downloads/fastlik-backend/src/cards/cards.service.ts:254)。这与其实际只调用 Mock/Unavailable 的选择逻辑并不一致，也使业务层绑定具体供应商。

### 4.4 当前使用状态

| 维度 | 结论 |
|---|---|
| 代码可达 | 是；`CardsModule` 被 `AppModule` 直接导入 |
| 前端实际引用 | 是；Prime Wallet 所有 Card API 均指向 `/v1/cards` |
| 单元/契约测试 | 广泛覆盖：CardsService、Swagger、Mock Provider、runtime binding、创建、余额、状态、限额、替换、续卡、timeline、transactions |
| 集成测试 | 有；包括 end-user activation 与 transaction provider registry 等 |
| DEV 真实调用证据 | 历史 journal 记录 Thredd Mock 检查通过，但仓库内没有可证明当前请求时间/次数/route 的访问日志 |
| TEST 真实调用证据 | 有 TEST 模式测试覆盖；没有当前 TEST 运行流量日志 |
| UAT/PRODUCTION | Provider 主链路 fail-closed；交易 Provider 明确 `LIVE_SCHEMA_UNAVAILABLE` |
| 是否废弃 | 否；它是当前 Prime Wallet 正式调用链路 |

## 5. 链路 B — `CardProcessorProvider`（Admin / Compatibility / Wallet Snapshot）

### 5.1 代码位置与接口

| 角色 | 代码位置 | 摘要 |
|---|---|---|
| Port | [card-processor.ts](/Users/ck/Downloads/fastlik-backend/src/card-processor/card-processor.ts:67) | `CardProcessorProvider`；创建、查询、激活、冻结、余额、PIN/CVV、替换、续卡 |
| DI/选择 | [thredd-adapter.module.ts](/Users/ck/Downloads/fastlik-backend/src/modules/thredd/adapter/thredd-adapter.module.ts:9) | `CARD_PROCESSOR_PROVIDER`；按全局 `THREDD_MODE` 选择 Live/Mock/Unavailable |
| Live Adapter | [thredd.adapter.ts](/Users/ck/Downloads/fastlik-backend/src/modules/thredd/adapter/thredd.adapter.ts:10) | `ThreddAdapter` 调用 `ThreddCardClient`，最终走 OAuth/mTLS HTTP |
| Mock Adapter | [mock-thredd.adapter.ts](/Users/ck/Downloads/fastlik-backend/src/modules/thredd/adapter/mock-thredd.adapter.ts:6) | `MockThreddAdapter` |
| Application Service | [card.service.ts](/Users/ck/Downloads/fastlik-backend/src/card-service/card.service.ts:55) | 管理端 Card 生命周期、持久化与快照 |
| Module | [card-service.module.ts](/Users/ck/Downloads/fastlik-backend/src/card-service/card-service.module.ts:8) | 同时注册两个 Controller 并导入 `ThreddModule` |
| Admin Controller | [card-service.controller.ts](/Users/ck/Downloads/fastlik-backend/src/card-service/card-service.controller.ts:41) | `/admin/tenants/:tenantId/cards` |
| Compatibility Controller | [cards-api.controller.ts](/Users/ck/Downloads/fastlik-backend/src/card-service/cards-api.controller.ts:14) | `/cards` 与历史兼容路由 |

### 5.2 调用方与路由

直接调用方：

1. `CardsApiController`：`/api/cards/*`；
2. `CardServiceController`：`/api/admin/tenants/:tenantId/cards/*`；
3. `WalletService.cardFundingSnapshot()`：调用 `CardService.getCardBalance()`，见 [wallet.service.ts](/Users/ck/Downloads/fastlik-backend/src/wallet/wallet.service.ts:72)。

典型路由：

- `POST /api/cards`、`POST /api/cards/create`
- `PATCH /api/cards/:id/activate|freeze|unfreeze`
- `GET /api/cards/:id`、`GET /api/cards/:id/balance`
- `POST/GET /api/cards/:id/pin`、`GET /api/cards/:id/cvv`
- `POST /api/cards/:id/replace|renew`
- `/api/admin/tenants/:tenantId/cards/*` 的创建、查询、快照、交易与安全操作。

### 5.3 Provider 解析方式

`selectCardProcessor()` 是全局选择：

- `THREDD_MODE=UAT|PRODUCTION` → `ThreddAdapter`
- `THREDD_MODE=MOCK` 且允许开关匹配 → `MockThreddAdapter`
- 其他 → 匿名 unavailable processor

它不查询 `TenantCardProviderConfig`，同一进程内所有租户共享同一 Provider 实现。

`CardService` 通过 `providerPayload` 是否存在推断并持久化 `THREDD` 或 `THREDD_MOCK`：[card.service.ts](/Users/ck/Downloads/fastlik-backend/src/card-service/card.service.ts:99)。这不是 Registry 返回的显式 Provider identity。

### 5.4 当前使用状态

| 维度 | 结论 |
|---|---|
| 代码可达 | 是；`CardServiceModule` 被 `AppModule` 和 `WalletModule` 导入 |
| 前端 Prime Wallet 调用 | 否；Prime Wallet 没有 `/cards` 或 `/admin/tenants/.../cards` 调用 |
| 管理端/兼容调用可能性 | 是；Controller 已发布，历史文档称兼容路由供 deployed Admin client 使用 |
| 单元/契约测试 | 有；CardService、两个 Controller、Swagger、Admin snapshots/timeline/transactions、Thredd module/adapter |
| 集成测试 | 有 Admin transactions/detail 等集成测试；有 Thredd UAT business-flow 规格测试 |
| DEV/TEST 真实调用证据 | 仓库没有当前访问日志。若部署配置为 approved MOCK，该链路会调用 MockThreddAdapter；若为 DISABLED 则 unavailable |
| UAT/PRODUCTION 能力 | 代码选择器会返回真实 ThreddAdapter，但缺官方凭据和真实执行证据 |
| 是否废弃 | 不能判定；代码可达且有兼容/管理端用途，禁止据此盘点直接清理 |

历史材料对 DEV `THREDD_MODE` 存在两种口径：一处记录 Mock 验证通过，Backend DEV baseline 又要求凭据到位前保持 `DISABLED`。在不读取实际部署变量和日志的本轮边界内，不能裁定当前运行值。

## 6. 链路 C — `CardProviderGateway`（Phase2 Tenant Configuration / Readiness）

### 6.1 代码位置与接口

| 角色 | 代码位置 | 摘要 |
|---|---|---|
| Port | [card-provider-gateway.ts](/Users/ck/Downloads/fastlik-backend/src/phase2/card-provider/card-provider-gateway.ts:42) | readiness、cardholder、Card、状态、余额、交易、Webhook normalize |
| Registry | [card-provider-gateway.registry.ts](/Users/ck/Downloads/fastlik-backend/src/phase2/card-provider/card-provider-gateway.registry.ts:9) | 按 `tenantId + environment` 查询数据库配置 |
| Service | [phase2-card-provider.service.ts](/Users/ck/Downloads/fastlik-backend/src/phase2/card-provider/phase2-card-provider.service.ts:8) | 只提供配置读取、保存和 readiness |
| Controller | [phase2-card-provider.controller.ts](/Users/ck/Downloads/fastlik-backend/src/phase2/card-provider/phase2-card-provider.controller.ts:16) | `/v2/admin/tenants/:tenantId/card-provider`；仅 SANDBOX |
| Thredd Skeleton | [thredd-adapter.skeleton.ts](/Users/ck/Downloads/fastlik-backend/src/phase2/card-provider/thredd-adapter.skeleton.ts:26) | 所有业务方法返回 `THREDD_SANDBOX_UNAVAILABLE`，readiness 为 CONTRACT_ONLY |
| Unavailable Adapter | [unavailable-card-provider.adapter.ts](/Users/ck/Downloads/fastlik-backend/src/phase2/card-provider/unavailable-card-provider.adapter.ts:1) | 缺配置/禁用/未知 Provider 时 fail-closed |

### 6.2 调用方与路由

当前只有管理配置与 readiness 调用：

- `GET /api/v2/admin/tenants/:tenantId/card-provider`
- `PUT /api/v2/admin/tenants/:tenantId/card-provider`
- `GET /api/v2/admin/tenants/:tenantId/card-provider/readiness`

`Phase2CardProviderService.readiness()` 是唯一调用 `CardProviderGatewayRegistry.resolve()` 的业务方法。没有 Controller 或 Service 调用 Gateway 的 `createCardholder`、`createCard`、`getCard`、`freezeCard`、`unfreezeCard`、`getBalance`、`listTransactions` 或 `normalizeWebhook`。

### 6.3 Provider 解析方式

这是三条链路中唯一查询租户级数据库配置的一条：

```text
tenantId + environment
  -> TenantCardProviderConfig
  -> status DISABLED / no row: Unavailable
  -> provider THREDD: new ThreddAdapterSkeleton()
  -> other: Unavailable
```

但 Registry 直接 `new` Adapter，没有使用 `CARD_PROVIDER_GATEWAY` DI token；也没有注册真实 Thredd Adapter。

### 6.4 当前使用状态

| 维度 | 结论 |
|---|---|
| 代码可达 | 是；经 `AppModule -> Phase2OnchainModule` 装载 |
| 可调用功能 | 只有 Admin 配置和 readiness；仅 SANDBOX |
| 卡业务执行 | 否；Gateway 卡业务方法无调用方且 Skeleton 全部拒绝 |
| 单元/Swagger测试 | 有；service、gateway skeleton、Phase2 OpenAPI |
| E2E 测试 | 有 Phase2 specialized E2E 对 skeleton readiness 的测试 |
| DEV 真实调用证据 | 无当前访问日志；代码允许配置/readiness 请求，但不能证明实际请求发生 |
| TEST/UAT/PRODUCTION | Controller 明确只允许 SANDBOX |
| 是否废弃 | 不能称为死代码；配置/readiness 路由可达。但业务执行部分目前是未接线骨架 |

## 7. `/api/v1/cards` 现状确认

结论明确：Prime Wallet 当前调用的 `/api/v1/cards` **落在链路 A**。

证据链：

1. Prime Wallet [backend-api.ts](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/src/lib/backend-api.ts:1007) 构造 `/v1/cards` 请求；其 API base 以 `/api` 结尾；
2. Backend 全局前缀为 `/api`；
3. [cards.controller.ts](/Users/ck/Downloads/fastlik-backend/src/cards/cards.controller.ts:55) 注册 `@Controller("v1/cards")`；
4. Controller 调用 `CardsService`；
5. `CardsService` 注入 `CARD_PROVIDER/CardProvider`；
6. [cards.module.ts](/Users/ck/Downloads/fastlik-backend/src/cards/cards.module.ts:27) 只可能返回 `MockCardProvider` 或 `UnavailableCardProvider`。

因此报告中“`/api/v1/cards` 仍为 Mock/Unavailable 路径”的判断成立。它不会因为 `THREDD_MODE=UAT` 自动转入链路 B 的真实 `ThreddAdapter`；相反，在链路 A 中会落到 `UnavailableCardProvider`。交易查询在 Live/UAT 模式还会进一步返回 `LIVE_SCHEMA_UNAVAILABLE`。

## 8. 三套接口与行为差异清单

### 8.1 接口签名

| 维度 | 链路 A `CardProvider` | 链路 B `CardProcessorProvider` | 链路 C `CardProviderGateway` |
|---|---|---|---|
| Scope 传递 | 每个 Provider input 都带 tenant/environment | 仅创建 command 带 tenant/environment；后续多以 publicToken 调用 | 每个方法显式传 `CardProviderScope` |
| 创建模型 | 虚拟/实体分方法；实体方法可选 | 虚拟/实体均为必选方法 | cardholder 与 Card 分两阶段；输入是宽泛 Record |
| 状态操作 | `setCardStatus/getCardStatus` | activate/freeze/unfreeze 分方法 | freeze/unfreeze 分方法 |
| 余额 | 字符串 minor units + providerUpdatedAt | bigint minor units | `Record<string,string>`，未冻结结构 |
| 限额 | 支持读写及恢复观察 | 不支持 | 不支持 |
| PIN/CVV | 不支持 | 支持 set/retrieve PIN、retrieve CVV | 不支持 |
| 替换/续卡 | 支持写入及 `get...` 恢复观察 | 支持写入，无观察方法 | 不支持 |
| 交易 | 独立 `CardTransactionProvider` | 由 CardService 读取持久化交易，Port 本身不含交易 | Port 定义 listTransactions，但无调用 |
| Webhook | 不在 Port 中 | 不在 Port 中 | 定义 normalizeWebhook，但无调用 |
| Readiness | 不在 Port 中 | 不在 Port 中 | Port 内建 readiness |
| Provider identity | Port 不声明 kind；Service 硬编码 THREDD | 用 providerPayload 推断 THREDD/THREDD_MOCK | `readonly provider: string` |

### 8.2 DTO 与公共 API

- **链路 A：** 面向终端用户；tenant/customer/environment 从 Cookie Session 派生；幂等键在 Header；返回 FastLink Card ID、严格 allowlist DTO、capabilities、签名游标，不暴露 Provider public token。
- **链路 B：** 面向 Admin/兼容调用；tenantId 出现在路由、请求体或 query；创建 DTO 直接包含 `cardProduct`、`cardHolder`、`deliveryAddress`，结构更接近 Thredd Programme；幂等键主要在请求体；同时保留多套兼容路由。
- **链路 C：** 面向 Admin 配置；DTO 暴露 Provider 类型、API Base URL 与 Secret reference 是否存在；它不是租户 Card 业务 DTO，也没有 Card 业务 Controller。

### 8.3 错误处理

- **链路 A：** 有按操作划分的 Provider contract/error normalizer、503/504 映射、运行环境绑定、幂等冲突和 provider-outcome-unknown 恢复；Unavailable 文案仍直接写 “Thredd UAT connectivity”。
- **链路 B：** Application Service 主要使用 Nest `BadRequest/Conflict/Forbidden/NotFound/Unauthorized`；匿名 unavailable processor 统一抛 `ServiceUnavailableException`；Thredd HTTP 层另有自己的传输/状态错误。整体错误 taxonomy 与链路 A 不同。
- **链路 C：** Skeleton 返回结构化 `THREDD_SANDBOX_UNAVAILABLE` 与 `externalProviderCalled:false`；Unavailable Adapter 返回 `CARD_PROVIDER_UNAVAILABLE`。没有真实业务错误映射。

### 8.4 配置和选择

- 链路 A：全局环境变量；Mock/Unavailable 二选一。
- 链路 B：全局环境变量；Live Thredd/Mock/Unavailable 三选一。
- 链路 C：数据库 `TenantCardProviderConfig`；按 tenant/environment 选择，但仅 Skeleton/Unavailable。
- 三者没有共享一个 Resolver、binding 版本或 capability registry。

### 8.5 持久化与身份

- 链路 A 直接写入 `provider: "THREDD"`，即便实际执行者是 Mock。
- 链路 B 根据 `providerPayload` 是否存在写入 `THREDD` 或 `THREDD_MOCK`。
- 链路 C 只保存 Tenant Provider 配置，不创建 Card。
- 三者对 Provider identity 的来源和语义不一致，未来迁移/回放可能无法仅凭字段判断原执行 Adapter。

## 9. 当前环境使用证据分级

| 链路 | 模块可达 | 测试覆盖 | 前端/内部静态调用 | 仓库内当前运行日志 | 可确认结论 |
|---|---:|---:|---:|---:|---|
| A | 是 | 广泛 | Prime Wallet 明确调用 | 无 | 正式钱包路径；运行时为 Mock 或 Unavailable |
| B | 是 | 广泛 | Admin Controllers；Wallet funding snapshot | 无 | 管理/兼容路径可用；可能为 Live/Mock/Unavailable，取决于全局配置 |
| C | 是 | 有 | 仅 Admin config/readiness | 无 | 配置/readiness 可达；Card 执行方法未接线且必定 unavailable |

“有真实调用记录”需要访问网关/服务访问日志、trace、部署变量快照或审计表。本轮授权仅做代码库只读盘点，且没有这类运行证据输入，因此不推断请求量或最后调用时间。

## 10. 初步保留与收敛建议（不执行）

### 10.1 更接近 canonical 基础的链路

**建议以链路 A 的外部 API、终端状态机和严格 DTO 作为 canonical 业务基础，同时吸收链路 C 的 tenant/environment Resolver 设计与链路 B 的真实 Thredd Adapter 能力。**

理由：

- `/api/v1/cards` 已被 Prime Wallet 实际依赖；
- tenant/customer/environment 来自可信 Session，而不是由终端请求体选择；
- DTO、幂等、游标、恢复和公共字段边界更严格；
- 但其 `CardProvider` 仍需去除硬编码 THREDD，并获得按租户解析与真实 Adapter。

这不是建议原样保留链路 A 的现有 Provider 选择器，而是建议保留其公共 API 与 Application Service 语义作为迁移锚点。

### 10.2 待收敛对象

- **链路 B：** `ThreddAdapter`、OAuth/mTLS、PIN/CVV 与供应商客户端能力值得保留；重复的公共/兼容 Controller、`CardProcessorProvider` 与平行 CardService 应视为迁移来源，而非第二条永久主链路。
- **链路 C：** `TenantCardProviderConfig`、按 tenant/environment resolve、Secret reference 模型值得保留；宽泛 Record 接口、直接 `new` skeleton 和无调用的业务方法应视为 contract-only 设计稿，待合并后 sunset。
- **CardTransactionProvider：** 应作为 canonical Card Provider 的 capability 或明确的领域子 Port，由同一 tenant binding 解析，避免独立全局模式漂移。

### 10.3 后续设计阶段必须先回答

1. canonical Card Port 是否采用 capability 子接口，如何容纳 PIN/CVV、limits、transactions、webhook；
2. 现有 Card 行的 Provider/binding/version 如何迁移，确保历史卡继续路由原 Adapter；
3. `/api/cards` 与管理端兼容路由的真实客户端及 sunset 期限；
4. Wallet funding snapshot 对链路 B 的依赖如何迁移；
5. Tenant Provider 配置与全局 UAT/PRODUCTION 安全门禁如何同时生效；
6. UAT 前如何用双 Adapter conformance 测试证明同一 `/api/v1/cards` 可按租户选择不同实现。

## 11. 本轮边界与未验证事项

- 未修改任何 Backend 或 Prime Wallet 代码、测试、配置、环境变量或数据库。
- 未运行测试；测试状态仅按代码与既有记录盘点。
- 未调用 DEV/TEST/PRODUCTION 服务，未读取部署日志，未重启或部署。
- 未读取或输出任何 Secret 实际值、真实客户标识或证书内容。
- 未判定任何链路为可删除死代码；仅确认链路 C 的 Card 执行方法当前无业务调用方。

