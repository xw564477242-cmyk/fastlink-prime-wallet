# 第三方 API 可拔插架构与租户统一 API 现实状态复查

**报告日期：** 2026-09-11  
**复查对象：** FastLink Backend `origin/dev=f84e60acdfd1839b00603fdd1941e5a7d6102714`、Prime Wallet `origin/dev=33d70fa51bc33c3d9858d54f7ef71315fcfefabb`  
**架构约束：** 所有第三方 API 均采用可拔插 Provider/SPI；租户仅使用统一、Provider 中立的 FastLink API  
**总体结论：** `PARTIALLY COMPLIANT — ARCHITECTURE GATE BLOCKED`

## 1. 执行摘要

项目已经建立多组 Provider-neutral 接口、Registry、配置生命周期和统一业务 DTO，说明“可拔插、统一 API”原则已被部分落实，而不是停留在文档层面。

但当前现实状态仍不符合完整架构要求：

1. Cards 同时存在 `CardProcessorProvider`、`CardProvider`、Phase2 `CardProviderGateway` 三套抽象；
2. 管理端 Thredd Live 链路与钱包 `/api/v1/cards` 链路没有汇合；
3. 钱包 Card Provider 由全局 `THREDD_MODE` 选择，不按租户配置解析；
4. 唯一按租户/环境查询配置的 Phase2 Card Registry 仍返回不执行 HTTP 的 Thredd skeleton；
5. Payment Provider 虽已有 `PaymentProvider` SPI 和 Registry，业务服务仍直接指定 `CREGIS`，没有根据租户能力/策略选择 Provider；
6. Provider 类型、Cregis 名称、Cregis 回调路由和 Cregis 专属状态仍泄漏到部分业务/API 层；
7. 新增 Provider 仍需修改联合类型、静态配置表、Nest Module 注册和部分业务分支，尚未达到“只增加 Adapter 与配置即可接入”的目标；
8. 缺少统一的 Provider conformance、tenant routing 和 API neutrality 架构门禁，无法防止后续再次旁路 SPI。

因此，应将当前状态定义为：**接口抽象已具备，支付域 SPI 接近成形，但 Cards 与支付业务尚未形成一个可按租户切换、对租户完全 Provider 中立的统一运行时。**

## 2. 审计判定标准

本报告按以下强制标准判断是否达标：

### 2.1 可拔插 Provider/SPI

- 业务 Controller 和 Application Service 只依赖 FastLink 领域 Port；
- Adapter 独占第三方 URL、鉴权、签名、原始 DTO、状态码和错误翻译；
- Provider 通过 Registry/DI 注册，新增 Provider 不修改既有业务流程；
- Provider 选择由受审计的租户 + 环境 + 能力配置决定，而不是全局单一开关；
- 同一领域只有一个 canonical Port、一个选择机制和一套 conformance tests；
- 未注册、重复注册、禁用、配置错误及能力不支持均 fail-closed。

### 2.2 租户统一 API

- 终端租户/用户调用 FastLink 统一资源 API，不提交 `provider`、Provider 凭据或 Provider-specific payload；
- tenant、customer、environment 从可信认证上下文派生，不由请求体选择；
- 公共响应使用 FastLink ID、状态、错误码和游标，不暴露 Provider 类型或外部 ID，除非是受控 Admin/审计接口；
- Webhook 可有 Provider-specific ingress，但必须立即验证并归一化为统一内部事件；业务状态机不得按 Provider 分叉；
- Provider 切换不改变租户 API 路径、请求/响应模型或幂等语义。

## 3. 已实现且符合方向的能力

| 能力 | 状态 | 代码事实 |
|---|---|---|
| Payment Provider SPI | 已实现骨架 | `PaymentProvider` 定义创建、查询、退款、回调验证；wire-specific 字段约定留在 Adapter |
| Payment Registry | 已实现 | `ThirdPartyProviderRegistry` 支持注册、重复检测、禁用/配置错误 fail-closed |
| Payment 生命周期配置 | 已实现 | `PaymentProviderConfigurationService` 和 Lifecycle Manager 支持 enable、timeout、endpoint policy 与配置状态 |
| 终端 Card Port | 已实现 | `/api/v1/cards` 业务服务依赖 `CardProvider`，对创建、状态、余额、限额、替换、续卡定义了 Provider-neutral 方法 |
| 管理 Card Port | 已实现 | `CardService` 依赖 `CardProcessorProvider`，Thredd Adapter 与 Mock Adapter 实现该接口 |
| 租户/环境作用域 | 多数路径具备 | 终端 Card、Wallet 和 Third-party Asset 路径从认证 Session 派生 tenant/customer/environment |
| 外部响应归一化 | 部分具备 | Cards、Transactions、Wallet DTO 和错误码大多采用 FastLink canonical contract |
| Provider 隔离 | 部分具备 | 未配置或未批准模式返回 unavailable，不自动降级到真实/错误环境 |
| Phase2 tenant registry | 仅骨架 | 能按 `tenantId + environment` 查询 Card Provider 配置，但 Thredd 只返回 contract-only skeleton |

## 4. 架构现实图

```text
Prime Wallet
    |
    | /api/v1/cards                  统一外部路径：基本达标
    v
CardsController -> CardsService -> CardProvider
                                  -> MockCardProvider / Unavailable
                                  X  未接 Thredd Live、未按租户解析

Admin / compatibility APIs
    |
    | /api/cards, /api/admin/tenants/:tenantId/cards
    v
CardService -> CardProcessorProvider -> ThreddAdapter / MockThreddAdapter
                                      全局 THREDD_MODE 选择

Phase2 Admin configuration
    |
    v
CardProviderGatewayRegistry -> TenantCardProviderConfig
                            -> ThreddAdapterSkeleton（不执行 HTTP）

Tenant third-party asset API
    |
    | /api/v2/wallet/third-party/*
    v
ThirdPartyAssetService -> ThirdPartyProviderRegistry -> CregisProvider
                       但 Service 多处硬编码 CREGIS
```

结论：统一 API、Provider Port、tenant registry 各自存在，但没有合并为唯一执行链路。

## 5. P0：违反核心架构约束的硬阻塞项

| 编号 | 差距 | 现实证据与影响 | 完成标准 |
|---|---|---|---|
| TP-ARCH-P0-01 | Cards 存在三套 Provider 抽象 | `CardProcessorProvider`、`CardProvider`、`CardProviderGateway` 能力和选择方式不同；同一业务可能走不同 Adapter | 选定一个 canonical Card Provider Port；其余通过兼容层迁移并最终删除，不允许业务模块直接选择不同 Port |
| TP-ARCH-P0-02 | 钱包与管理端 Card 执行链路分裂 | `/api/v1/cards` 使用 `CardProvider`，只绑定 Mock/Unavailable；管理端 `CardService` 使用另一 Port 并可选择 Live Thredd | 所有终端、Admin 和内部 Card 用例经同一 Application Service/Port；权限差异留在 Controller/Policy，不复制 Provider 链路 |
| TP-ARCH-P0-03 | Card Provider 不是按租户解析 | `CardsModule.selectCardProvider()` 和 `selectCardProcessor()` 都使用全局 `THREDD_MODE`/环境变量 | 实现 `resolve(tenantId, environment, capability)`；从受审计 TenantProviderBinding 选择已注册 Adapter，不由进程级单一模式决定所有租户 |
| TP-ARCH-P0-04 | 可按租户解析的 Phase2 Registry 不可执行 | `CardProviderGatewayRegistry` 查询 `TenantCardProviderConfig`，但 THREDD 返回 contract-only skeleton | 将 tenant registry 接入 canonical Card Port，并注册真实 Thredd Adapter；skeleton 不得出现在正式业务执行图 |
| TP-ARCH-P0-05 | Card 业务持久化硬编码 THREDD | `CardsService` 创建和唯一键查询直接写入/匹配 `provider: "THREDD"` | Provider kind 必须来自已解析的 Adapter/Binding，并作为内部审计元数据持久化；业务逻辑不得假设唯一发行商 |
| TP-ARCH-P0-06 | Payment Service 硬编码 CREGIS | 创建订单、查询配置、Registry resolve、回调、证据 schema、Treasury account 等多处直接指定 `CREGIS` | Application Service 按租户 capability 解析 Provider；Cregis-specific 分支下沉 Adapter/Policy；统一状态机仅处理 canonical result/event |
| TP-ARCH-P0-07 | Provider 新增仍要求修改核心代码 | Provider kind 是 `"CREGIS" | "MOCK"` 联合类型；静态配置是穷举 Record；Module 工厂只注册 Cregis；DTO/Service 含 Provider 分支 | 新 Provider 只需新增 Adapter、registration/config descriptor、迁移/租户绑定和 conformance fixtures；不得修改订单状态机及公共 Controller |
| TP-ARCH-P0-08 | 租户公共响应泄漏 Provider | Third-party order 的 `publicOrder()` 返回 `providerType` 与 `externalProviderOrderId`；这会把租户契约绑定到供应商 | End-user DTO 只返回 FastLink `localOrderId` 和 canonical 状态；Provider 类型/外部 ID 仅限授权 Admin/审计接口 |
| TP-ARCH-P0-09 | 公共/兼容 Card API 边界不唯一 | 同时存在 `/api/v1/cards`、`/api/cards`、`/api/admin/tenants/:tenantId/cards` 和 Phase2 Provider API，行为和身份来源不同 | 发布唯一租户 API 和唯一 Admin API；制定兼容路径 sunset，禁止把 Provider-specific 能力放入另一套永久入口 |
| TP-ARCH-P0-10 | 缺少架构级自动门禁 | 现有测试验证局部 Port，但没有证明所有第三方网络调用都只能来自 Adapter，也没有证明业务层无 Provider 常量 | 增加静态依赖规则、AST/import boundary、Provider conformance、tenant routing、API schema neutrality 和“无业务硬编码 Provider”测试 |

## 6. P1：接口中立性与扩展性差距

| 编号 | 差距 | 要求 |
|---|---|---|
| TP-ARCH-P1-01 | ProviderConfig 含大量 Cregis 字段 | 将通用配置与 Adapter-specific typed config 分离；业务层只持有 opaque binding/config reference |
| TP-ARCH-P1-02 | SPI 仍保留 legacy method names | 移除 `createWithdrawal/queryOrder` 等兼容重复方法，统一 capability-based operation contract |
| TP-ARCH-P1-03 | Callback URL 固定为 Cregis | 改为统一 ingress，如 `/callbacks/:provider/:bindingId`，Registry 先解析 binding，再交给 Adapter 验签和归一化；路由不信任请求传入 Provider |
| TP-ARCH-P1-04 | 回调证据 schema 命名为 CREGIS | Adapter 保存原始脱敏 evidence；内部事件使用 `PROVIDER_CALLBACK_EVIDENCE_V1` 等 canonical envelope |
| TP-ARCH-P1-05 | Treasury account/name 硬编码 Cregis | 账户标识基于内部 binding/provider key 生成，展示名称保持 Provider 中立；Provider 信息进入受控 metadata |
| TP-ARCH-P1-06 | Admin DTO 将 config 设计成 Provider 联合结构 | Admin 可管理 Provider，但应使用 registry 提供的 schema/capability metadata，避免 Controller DTO 每接一个 Provider 都改代码 |
| TP-ARCH-P1-07 | 缺 capability negotiation | Registry 应声明 `ISSUE_VIRTUAL_CARD`、`PHYSICAL_CARD`、`PIN`、`CVV`、`LIMITS`、`DEPOSIT`、`REFUND` 等能力，业务在调用前 fail-closed |
| TP-ARCH-P1-08 | 缺租户切换/迁移模型 | 定义 active、draining、disabled、dual-read、callback-retention、历史订单归属和回滚策略 |
| TP-ARCH-P1-09 | Provider 选择与 Secret binding 未形成统一模型 | 建立 `TenantProviderBinding`：tenant、environment、domain、capabilities、providerKind、configRef、secretRef、status、version、effectiveAt |
| TP-ARCH-P1-10 | 错误响应可能暴露 Provider | 对租户统一返回 FastLink error taxonomy；具体 Provider、reason、上游 code 只进入内部 trace/audit |

## 7. P2：治理与长期演进差距

- 为 Cards、Payments、FX、KYC、On-chain、Banking 分别定义 canonical domain Port，禁止创建跨域“万能 ThirdPartyProvider”。
- 建立 Adapter SDK/模板：配置 schema、capabilities、health、redaction、idempotency、retry、error mapping、webhook verification。
- Provider 注册应具备唯一性、版本、环境 allowlist、生命周期、健康与降级策略。
- 建立架构决策记录，明确：公共 API 永不以 Provider 命名；Provider ID 仅为内部路由/审计信息。
- OpenAPI 契约测试应断言 end-user schema 中不存在 `provider`、`providerType`、`externalProviderOrderId`、原始上游状态或原始 payload。
- 建立 tenant A/B Provider 路由测试，证明同一 API、同一 DTO 可在不同租户解析到不同 Adapter，且绝不跨租户。
- 建立 Provider 替换演练：新订单切换、历史订单继续路由原 Provider、旧回调继续验签、回滚无数据混用。
- Provider readiness 应按 binding/capability 报告，不用一个全局 `THREDD_MODE` 或 `CREGIS_ENABLED` 代表全部租户。

## 8. 目标架构

```text
Tenant / Wallet / Admin
          |
          | FastLink canonical API
          v
Controller -> Application Service -> Domain Port
                                      |
                                      v
                         TenantProviderResolver
                         (tenant + env + capability)
                                      |
                                      v
                            Provider Registry
                         /         |          \
                    Thredd      Cregis      Future Adapter
                    Adapter     Adapter      Adapter
                         \         |          /
                          canonical result/event
                                      |
                         Domain state + Ledger + Audit
```

关键不变量：

1. Controller 不知道供应商；
2. Application Service 不出现 `THREDD`、`CREGIS` 等业务分支；
3. Resolver 只根据可信 tenant/environment/capability 和已批准 binding 选择；
4. Adapter 独占上游协议；
5. 公共 DTO、ID、错误、幂等、分页及状态机不随 Provider 改变；
6. 历史资源保留创建时的 binding/version，切换后仍能路由原 Provider；
7. 未注册、禁用、重复、配置错误或能力不足全部 fail-closed。

## 9. 建议实施顺序

1. 冻结新的第三方直连和 Provider-specific 公共 API；
2. 确定 Cards canonical Port，合并三套 Card 抽象；
3. 建立统一 `TenantProviderBinding + TenantProviderResolver + ProviderRegistry`；
4. 将真实 Thredd Adapter 接入统一 Card Port和 `/api/v1/cards`；
5. 清除 `CardsService` 中硬编码的 `provider: "THREDD"`；
6. 将 Payment Service 中 Cregis 选择、证据、Treasury 命名和回调验签下沉 Adapter；
7. 收敛 end-user DTO，移除 Provider 类型和外部订单 ID；
8. 统一 callback ingress 与 canonical internal event；
9. 增加架构、conformance、tenant routing 和 OpenAPI neutrality 门禁；
10. 完成双 Provider 测试 Adapter 验证：同一 API 对两个租户解析不同 Provider，不修改业务代码；
11. 再继续 Thredd 官方 UAT 凭据注入和真实联调。

## 10. 完成判据

只有同时满足以下条件，才可把架构 Gate 改为 PASS：

- 所有第三方网络调用只能从注册 Adapter 发起；
- 所有业务服务只依赖 canonical domain Port；
- 同一领域只有一个 Provider 选择路径；
- Provider 按 tenant + environment + capability 解析；
- 新增第二个真实或 conformance Adapter 时无需修改既有业务状态机和公共 Controller；
- 两个租户可通过同一公共 API 使用不同 Provider；
- end-user OpenAPI 不包含 Provider 类型、外部 ID、原始状态或原始 payload；
- Provider 切换、旧资源路由、回调保留、失败回滚和跨租户拒绝测试全部通过；
- Thredd、Cregis 等 Provider-specific 参数、鉴权、状态映射和错误只存在于对应 Adapter/配置层；
- 架构门禁进入 CI，后续旁路 SPI 会自动失败。

## 11. 最终差距裁决

当前实现可评价为：

> **Provider-neutral 接口已部分建立，Payment Registry 和生命周期管理已具备基础；但 Cards 三套 Port 并存、Provider 全局选择、业务服务硬编码具体供应商、Provider 信息泄漏到租户响应，均违反既定架构原则。**

> **在 TP-ARCH-P0-01 至 TP-ARCH-P0-10 关闭前，不能把系统认定为“所有第三方 API 已按可拔插模型设计并向租户提供统一 API”。Thredd UAT 接线必须在统一架构上完成，不应继续把真实 Thredd 仅接入现有管理端专用链路。**

## 附录：关键代码证据

- Backend `src/third-party/providers/third-party-asset-provider.ts`
- Backend `src/third-party/providers/third-party-provider.registry.ts`
- Backend `src/third-party/providers/payment-provider.config.ts`
- Backend `src/third-party/third-party.module.ts`
- Backend `src/third-party/third-party-asset.controller.ts`
- Backend `src/third-party/third-party-asset.service.ts`
- Backend `src/cards/providers/card-provider.ts`
- Backend `src/cards/cards.module.ts`
- Backend `src/cards/cards.service.ts`
- Backend `src/card-processor/card-processor.ts`
- Backend `src/modules/thredd/adapter/thredd-adapter.module.ts`
- Backend `src/card-service/card-service.controller.ts`
- Backend `src/card-service/cards-api.controller.ts`
- Backend `src/phase2/card-provider/card-provider-gateway.registry.ts`
- Backend `src/phase2/card-provider/thredd-adapter.skeleton.ts`
- Backend `src/app.module.ts`
- Prime Wallet `src/lib/backend-api.ts`
- Prime Wallet `docs/FASTLINK_WALLET_RUNTIME.md`

