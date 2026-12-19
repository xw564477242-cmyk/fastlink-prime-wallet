# Card Provider 实现前置决策取证

**日期：** 2026-09-11  
**性质：** 只读取证与决策建议  
**Backend 基线：** `origin/dev=f84e60acdfd1839b00603fdd1941e5a7d6102714`  
**Prime Wallet 基线：** `origin/dev=33d70fa51bc33c3d9858d54f7ef71315fcfefabb`

## 1. 执行结论

1. `Card` Schema 不存在 `bindingId`、`bindingVersion` 或与 `TenantCardProviderConfig` 的关联字段，因此 binding 缺口属于**结构性全量缺失**；本轮未访问数据库，无法给出存量 Card 行数。
2. 现有 `provider`、`providerPublicToken`、`createdAt`、事件/审计与 ProviderOperation 可作为归属调查线索，但仅靠当前 Schema 字段无法可靠生成 binding version。当前 `THREDD_MODE` 绝不能用于历史回填。
3. 链路 B 的管理端、兼容 API、Wallet funding snapshot 均为 HTTP 请求触发；相关目录未发现 Cron/Interval/Timeout 定时触发。代码只能证明入口可达，不能证明当前真实流量。
4. DEV `DISABLED` 是正式稳态基线、开发模板和代码默认值；`MOCK` 来自 TEST CI、历史可选能力文档，以及 2026-09-08 的一次验证记录。该记录同时声明无 commit、无 push、无远程源码部署。因此两种口径主要描述不同环境/阶段，不足以证明当前部署配置漂移。
5. 本轮未获准访问 Railway 日志、部署变量或数据库实例，故“当前 Railway DEV 实际值”和“真实路由调用量”仍需单独授权才能最终确认。

## 2. 历史 Card binding 缺口

### 2.1 Schema 字段存在性

Backend [schema.prisma](/Users/ck/Downloads/fastlik-backend/prisma/schema.prisma:515) 中 `Card` 当前字段包括：

- `tenantId`
- `customerId`
- `environment`
- `provider`，默认 `THREDD`
- `providerPublicToken`
- `customerReference`
- `productTemplateId`
- `version`
- `createdAt` / `updatedAt`

没有：

- `bindingId`
- `bindingVersion`
- `providerConfigId`
- `tenantCardProviderConfigId`
- 与 `TenantCardProviderConfig` 的 relation

`Card.version` 是 Card 行的乐观锁/状态版本，不能解释为 Provider binding version。

`TenantCardProviderConfig` 位于 [schema.prisma](/Users/ck/Downloads/fastlik-backend/prisma/schema.prisma:1705)，字段包含 tenant、environment、provider、status、API/Secret references 和时间戳，但：

- 唯一键只有 `tenantId + environment`；
- 没有显式配置版本号；
- 没有历史版本表；
- 没有 Card 外键指向该配置；
- 当前 Phase2 Registry 只读取该表做 config/readiness，未接入现行 Card 创建链路。

### 2.2 缺失范围

| 项目 | 结论 |
|---|---|
| Schema 是否支持 Card binding | 否 |
| 新旧 Card 是否可能持久化 `bindingId/bindingVersion` | 按当前 Schema 均不能 |
| 结构性缺失范围 | 全部 Card 行 |
| 实际存量 Card 数量 | 未统计；需要数据库只读授权 |
| 缺失比例 | 从 Schema 能力看为 100%；若以实际行数计，分母需要数据库统计 |

这里的“100%”表示所有现存 Card 行都没有专用 binding 字段，不代表本轮读取或导出了任何 Card 记录。

### 2.3 可推断线索与可信度

| 线索 | 可推断内容 | 可信度 | 限制 |
|---|---|---:|---|
| `Card.provider` | 粗略 Provider/Mock 标签 | 低至中 | 链路 A 固定写 `THREDD`，即使实际为 Mock；链路 B 才可能写 `THREDD_MOCK` |
| `Card.providerPublicToken` | 资源关联与 Adapter 对账候选 | 低 | token 形态不是可靠 Provider 身份，不能用于生成 binding version |
| `Card.createdAt` | 与部署/配置时间线关联 | 中 | 只有存在可信的历史 Deployment/配置快照时才有意义 |
| `CardEvent.source/payload` | 创建路径或记录来源线索 | 中 | 现有业务可能写供应商名，但不包含不可变 binding/version |
| `CardLifecycleEvent` | 操作时间、类型、幂等操作关联 | 中 | 主要记录业务生命周期，不保证记录实际 Adapter |
| `AuditLog.metadata` | 当时记录的 Provider/环境线索 | 中 | 取决于写入路径；历史语义不统一，需交叉验证 |
| `ProviderOperation.request/response` | 链路 A 创建、恢复和结果快照线索 | 中至高 | 只覆盖使用该模型的操作；没有 binding version |
| 部署 SHA + 当时 `THREDD_MODE` 快照 | 确认特定时间段的全局选择器 | 高 | 当前仓库没有完整部署变量历史；需单独日志/部署证据授权 |
| 当前 `THREDD_MODE` | 无法证明历史归属 | 不可用 | 可变进程配置，不能倒推旧 Card |

### 2.4 一次性回填依据判定

当前仅凭代码 Schema和仓库文档，**不存在可对所有历史 Card 自动、无歧义回填 `bindingId + bindingVersion` 的充分依据**。

可能形成部分可靠归属的前提是：

1. 获得只读 Card 聚合统计；
2. 获得创建时间段对应的部署 SHA 和 Provider 配置快照；
3. 将 Card、ProviderOperation、CardEvent、CardLifecycleEvent、AuditLog 按不可逆哈希/内部关联做结构性核对；
4. 多项证据一致才判定归属；
5. 冲突或证据不足的记录保持 `UNRESOLVED`，不得依据当前模式猜测。

本轮不设计或执行回填脚本。

## 3. 链路 B 代码层真实调用特征

### 3.1 管理端租户 Cards

入口：[card-service.controller.ts](/Users/ck/Downloads/fastlik-backend/src/card-service/card-service.controller.ts:41)

路径：

```text
HTTP /api/admin/tenants/:tenantId/cards/*
  -> CardServiceController
  -> CardService
  -> CardProcessorProvider
```

调用特征：

- 由 Admin HTTP 请求触发；
- 创建、查询、状态、余额、PIN/CVV、替换、续卡等属于用户/运营交互；
- snapshot、timeline、transactions 中部分路径只读本地持久化状态，部分 Card 操作会调用 Provider；
- Controller/Service 目录未发现 Cron、Interval 或 Timeout 定时触发；
- 有单元、HTTP、Swagger 与部分集成测试覆盖。

代码无法确认：调用方名称、当前请求量、最后调用时间、成功率、环境分布。

### 3.2 历史兼容 `/api/cards`

入口：[cards-api.controller.ts](/Users/ck/Downloads/fastlik-backend/src/card-service/cards-api.controller.ts:14)

路径：

```text
HTTP /api/cards/*
  -> CardsApiController
  -> CardService
  -> CardProcessorProvider
```

调用特征：

- 由 HTTP 客户端交互触发；
- 包括 `/cards`、`/cards/create`、`activate/freeze/unfreeze`、按 ID 变体、balance、PIN/CVV、replace/renew、timeline/transactions；
- 历史验收文档称部分兼容路由供 deployed Admin client 使用，但这不是当前流量证据；
- 未发现后台轮询器或定时任务直接调用该 Controller；
- 有 Controller 与 Swagger 测试。

代码无法确认：历史客户端是否仍在线、哪些兼容路径仍有流量、是否存在外部 API client。

### 3.3 Wallet funding snapshot

入口：[wallet.controller.ts](/Users/ck/Downloads/fastlik-backend/src/wallet/wallet.controller.ts:192)

```text
GET /api/admin/tenants/:tenantId/wallet/cards/:cardId/funding-snapshot
  -> WalletController
  -> WalletService.cardFundingSnapshot()
  -> Promise.all(
       Ledger trial balance,
       Treasury position,
       CardService.getCardBalance()
     )
  -> CardProcessorProvider.getCardBalance()
```

调用特征：

- Admin GET 请求触发；
- 每次请求会调用一次 `CardService.getCardBalance()`；该方法会调用当前全局选择的 Processor，并写入/更新 CardBalance 和 CardEvent，因此不是严格的纯本地快照；
- 使用 `Promise.all`，没有本文件内轮询或自动重试调度；
- `WalletService` 对 `CardService` 的静态引用仅确认该 funding snapshot 用例；
- 有 WalletService 单元测试。

代码无法确认：页面是否自动刷新、外部客户端调用频率、当前 SLA 和实际 Provider调用次数。前端或其他仓库的轮询行为也不能由 Backend 单仓静态引用完全排除。

### 3.4 定时与后台触发核对

在 `src/card-service`、`src/wallet`、`src/cards` 范围内检索：

- 未发现 `@Cron`；
- 未发现 `@Interval`；
- 未发现 `@Timeout`。

因此三类链路 B 调用从当前代码看均是请求驱动，而非 Scheduler 定时执行。该结论不等于不存在外部定时客户端。

### 3.5 必须另行获得日志授权的项目

如需完成“真实流量”而非“代码可达性”取证，必须单独批准读取非生产运行证据：

- 各路由 DEV 请求数和最后调用时间；
- 状态码、延迟和失败分类聚合；
- 调用方身份类别或 API client ID 的脱敏聚合；
- 对应 Deployment ID、源码 SHA 和时间窗口；
- funding snapshot 是否由 UI 自动刷新；
- Provider 外调次数及 Mock/Unavailable 分类；
- TEST 是否只有 CI 测试流量，还是存在人工/系统调用。

该授权不得允许输出 Cookie、Token、请求体、PAN、PIN、CVV、真实 tenant/customer/card ID 或 Secret。

## 4. DEV `MOCK` / `DISABLED` 口径核实

### 4.1 `DISABLED` 来源

| 来源 | 日期/位置 | 表述 |
|---|---|---|
| DEV baseline | 2026-07-24 建立，2026-09-09 有后续提交 | [DEV-BASELINE.md](/Users/ck/Downloads/fastlik-backend/docs/environment/DEV-BASELINE.md:15)：官方 sandbox 凭据前 Thredd 保持 DISABLED |
| DEV runtime contract | 同一 baseline | [DEV-BASELINE.md](/Users/ck/Downloads/fastlik-backend/docs/environment/DEV-BASELINE.md:27)：`THREDD_MODE=DISABLED` |
| Development env template | 当前 `origin/dev` | [.env.development.example](/Users/ck/Downloads/fastlik-backend/.env.development.example:16)：`THREDD_MODE=DISABLED` |
| 通用 env template | 当前 `origin/dev` | `.env.example`：`THREDD_MODE=DISABLED` |
| 代码默认值 | 当前 `origin/dev` | [env.validation.ts](/Users/ck/Downloads/fastlik-backend/src/common/config/env.validation.ts:159)：变量缺失时默认 `DISABLED` |
| PR workflow | 当前 `origin/dev` | `.github/workflows/pull-request.yml` 使用 `DISABLED` |

### 4.2 `MOCK` 来源

| 来源 | 日期/位置 | 实际语义 |
|---|---|---|
| TEST workflow | 当前 `origin/dev` | `.github/workflows/test-environment.yml` 明确 `FASTLINK_ENVIRONMENT=TEST`、`THREDD_MODE=MOCK`、`ALLOW_TEST_PROVIDER_STUB=true` |
| Sprint acceptance | 2026-07-21 起 | 说明 Mock 的选择能力和示例配置，不证明当前 DEV 部署值 |
| Integration docs | 当前文档 | 说明 Sandbox 只有在 `THREDD_MODE=MOCK + ALLOW_SANDBOX_PROVIDER_MOCK=true` 时才允许 Mock |
| History journal | 2026-09-08 条目 | 记录“DEV … Thredd MOCK 全部通过”；同一条目明确“无 commit、无 push、无远程源码部署” |
| Phase2 历史提交 | 2026-08-20 | “fail-closed mock mode、externalProviderCalled=false”，描述 contract-only 骨架验证，不是 Live Thredd 或当前 Railway值 |

### 4.3 代码层实际行为

代码不强制 DEV 永远为 DISABLED；它定义的是：

```text
THREDD_MODE 未设置 -> DISABLED

FASTLINK_ENVIRONMENT=SANDBOX:
  THREDD_MODE=MOCK
  + ALLOW_SANDBOX_PROVIDER_MOCK=true
    -> 链路 A 选择 MockCardProvider
    -> 链路 B 选择 MockThreddAdapter

  THREDD_MODE=DISABLED 或缺少允许开关
    -> 链路 A/B 均 unavailable

  THREDD_MODE=UAT|PRODUCTION
    -> env validation 拒绝 SANDBOX 启动
```

所以：

- **代码默认状态：`DISABLED`。**
- **DEV 稳态基线要求：`DISABLED`。**
- **Mock 是显式、双开关、非生产能力，不是默认状态。**
- **TEST CI 明确使用 Mock。**
- **某次 DEV/local 验证可以临时使用 Mock，但不能据此证明当前远程 DEV 仍为 Mock。**

### 4.4 根本原因判定

当前证据更支持“描述对象和时间阶段不同”，而不是已经证明的配置漂移：

1. `DISABLED` 文档描述凭据到位前的 DEV 稳态治理要求；
2. `MOCK` 文档一部分描述可选能力，一部分描述 TEST CI；
3. 2026-09-08 `MOCK` 记录属于验证结果，并明确没有远程源码部署；
4. 缺少该验证是否临时改过本地/DEV 进程变量、是否恢复的配置时间线；
5. 本轮未读取 Railway 当前变量，因此不能把远程实际状态宣布为 DISABLED 或 MOCK。

### 4.5 采信建议

- 架构和发布基线应采信：**DEV 预期稳态为 `DISABLED`。**
- 代码行为应表述为：**默认 DISABLED；仅显式双开关时允许 SANDBOX Mock。**
- TEST 应单独表述为：**CI 使用 MOCK，不代表 DEV。**
- 2026-09-08 记录应改称：**一次 Thredd Mock 验证通过记录，不是当前 Railway DEV 配置证明。**
- 当前 Railway DEV 实际值应保持：**UNKNOWN — 需单独授权读取变量元数据/部署证据确认。**

## 5. 决策建议

### 5.1 Historical Card Binding Attribution Gate

- 方向：保持 BLOCKED。
- 原因：Schema 结构性全量缺失，现有字段语义不一致。
- 下一步：单独批准只读数据库聚合和历史部署/配置时间线取证；按多源一致性划分 `DETERMINISTIC / PROBABLE / CONFLICTED / UNRESOLVED`。
- 禁止：使用当前 `THREDD_MODE`、token 形态或单一 `provider` 字段自动回填。

### 5.2 Legacy API Traffic Attribution Gate

- 方向：保持 BLOCKED。
- 原因：静态代码只证明三类入口可达且请求驱动，不证明当前调用量。
- 下一步：单独申请 DEV/TEST 登录日志、网关聚合和 Deployment metadata 只读权限，形成路由/调用方/时间窗口聚合。
- 禁止：在没有零流量观察窗口前删除或改变链路 B。

### 5.3 DEV Provider Mode Reconciliation Gate

- 代码/治理结论：`DISABLED` 为默认和正式稳态；`MOCK` 是 TEST 或显式临时验证能力。
- 远程运行结论：当前 Railway DEV 值未知。
- 下一步：单独批准读取当前非敏感变量状态（只输出枚举/布尔，不输出 Secret）、Deployment ID/SHA 和历史变更时间线。
- 收口标准：形成带时间区间的 `MOCK -> DISABLED` 或其他实际状态记录，而不是继续保留无时间维度的矛盾描述。

## 6. 本轮安全边界

- 未访问任何数据库实例、Railway、Cloudflare、运行日志或第三方服务。
- 未读取或输出任何 Card、用户、租户或 Secret 实际数据。
- 未写入或回填 binding。
- 未修改代码、测试、Provider 配置或环境变量。
- 仅新增本取证报告。
