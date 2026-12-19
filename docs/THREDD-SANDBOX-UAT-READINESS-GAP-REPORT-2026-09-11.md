# Thredd 沙盒 UAT 接入准备状态复查与差距清单

**报告日期：** 2026-09-11  
**报告状态：** FINAL — PRE-CREDENTIAL REVIEW  
**总体 Gate：** `UAT ENTRY BLOCKED`  
**适用范围：** FastLink Backend、Prime Wallet、Railway/Cloudflare UAT 部署边界、Thredd OAuth/mTLS、Cards、Transactions、Webhook/EDS 与验收证据

> 本报告的 Provider 架构前置条件详见 [第三方 API 可拔插架构与租户统一 API 现实状态复查](./THIRD-PARTY-API-PLUGGABILITY-AND-TENANT-UNIFIED-API-GAP-REPORT-2026-09-11.md)。Thredd UAT 不得继续接入仅供管理端使用的旁路；必须先汇入按租户解析的 canonical Card Provider Port。

## 1. 管理层结论

FastLink 已具备较完整的 Thredd 技术骨架：OAuth private-key JWT、mTLS 材料加载、Token 缓存、Thredd Card Adapter、主要卡生命周期操作、交易客户端、Webhook 事件处理和财务入账框架均已存在。该状态不是“尚未开始接入”。

但当前仍不满足“官方凭据到位即可开展端到端 UAT”。主要原因是：

1. 尚无独立、可核验的 UAT 部署环境；
2. 钱包正式 `/api/v1/cards` 链路未接入 Live Thredd，管理端与用户端存在两套 Card 架构；
3. Live 卡交易 Provider 未实现；
4. Webhook/EDS 代码拒绝 UAT，且当前自定义鉴权头尚未与 Thredd 客户专属规范对齐；
5. OAuth 启动校验、健康检查与实际 private-key JWT/mTLS 实现不一致；
6. Prime Wallet 虽识别 `UAT` 枚举，但所有主要业务门禁、readiness 和部署流水线均只允许 `SANDBOX/TEST`；
7. 客户专属 Programme、Card Product、Scope、Region、Webhook 和证书参数尚未冻结；
8. 没有任何可以支持官方 UAT PASS 的真实 OAuth/mTLS、业务 API 或 Webhook 执行证据。

因此：**可以接收并在批准的 Secret Manager 中保管凭据，也可以进行离线证书预检；在 P0 关闭前，不得把凭据注入现有 DEV/TEST/PRODUCTION 环境，也不得宣告正式 UAT 开始。**

## 2. 复查基线与证据等级

### 2.1 代码基线

| 组件 | 审阅基线 | 工作区说明 |
|---|---|---|
| FastLink Backend | `origin/dev=f84e60acdfd1839b00603fdd1941e5a7d6102714` | 本机当前分支为 `codex/fix-callback-event-prisma-mapping`，HEAD 为 `9777084`，另有两处与 Thredd 无关的测试修改；本报告直接读取 `origin/dev` 文件内容，不以工作分支代替审阅基线 |
| Prime Wallet | `origin/dev=33d70fa51bc33c3d9858d54f7ef71315fcfefabb` | HEAD 与 `origin/dev` 一致；`docs/history-journal.md` 有用户未提交修改，本次未触碰 |
| 部署环境 | 历史记录：Railway 有 `development-A`、`test`、`production`，无独立 UAT | 本次未登录外部控制台复核，故作为“待运行环境复证”的硬阻塞项 |

### 2.2 证据等级

- **A — 当前代码实证：** 直接从上述 `origin/dev` 基线读取。
- **B — 本次本地验证：** Prime Wallet 相关 81 项无外部调用测试通过。
- **C — 既有测试记录：** 历史材料记录 Thredd/Webhook/Readiness 16 个套件、181 项测试通过；本次未在后端冻结基线上重跑。
- **D — 外部事实待复证：** Railway 环境、出口 IP、Thredd allowlist、客户专属凭据和官方合同参数。

Mock、静态样例、公开 Collection、配置“有值”检查及本地单元测试均不得作为官方 UAT PASS 证据。

## 3. 当前准备状态

| 能力域 | 状态 | 判断 |
|---|---|---|
| Thredd 模块结构 | 基本就绪 | auth、adapter、card、transaction、webhook、logging 已实现 |
| OAuth | 基本就绪 | 已实现 `client_credentials + private_key_jwt + PS256`；DCR/SSA 路径存在 |
| mTLS | 部分就绪 | 能加载 PEM/Base64/Path、CA、passphrase；缺证书完整性预检和真实握手证据 |
| Token 与 HTTP 安全 | 基本就绪 | 缓存、过期窗口、401 刷新、超时、有限重试、响应大小限制和脱敏日志存在 |
| 管理端 Card API | 接近可联调 | `CardService -> CardProcessorProvider -> ThreddAdapter` 链路存在 |
| 钱包 Card API | 未就绪 | `/api/v1/cards` 仍使用另一套只支持 Mock/Unavailable 的 CardsModule |
| 卡交易查询 | 未就绪 | Live/UAT 模式返回 `LIVE_SCHEMA_UNAVAILABLE` |
| Webhook/EDS | 未就绪 | 租户查询和事件处理只接受 SANDBOX/TEST；官方安全契约未冻结 |
| 财务事件与入账框架 | 基本就绪 | CardTransaction、Wallet、Journal、Treasury、Audit 状态机存在，但缺真实 UAT 证据 |
| Prime Wallet UAT | 未就绪 | 业务门禁、readiness、CI/CD 均拒绝或未覆盖 UAT |
| 独立 UAT 基础设施 | 未证实/视为缺失 | 无当前 service、数据库、域名、密钥集、静态出口 IP 和部署证据 |
| 官方真实验收证据 | 缺失 | OAuth、mTLS、只读 API、卡生命周期、交易和 Webhook 均无客户专属执行证据 |

## 4. 合并版 P0 硬阻塞清单

以下项目全部关闭后，Gate 才能从 `UAT ENTRY BLOCKED` 变更为 `READY TO TEST`。

| 编号 | 硬阻塞项 | 当前证据与影响 | 完成标准 |
|---|---|---|---|
| T-UAT-P0-01 | 建立独立 UAT 环境 | 历史部署记录中无独立 UAT；后端配置只允许 `FASTLINK_ENVIRONMENT=UAT` 搭配 `THREDD_MODE=UAT` | 独立 Backend service、数据库/Schema、域名、变量集、日志、部署流水线和回滚方案；不得复用 TEST/PROD |
| T-UAT-P0-02 | 统一唯一 Card Provider 主链路 | 后端 `src/cards/cards.module.ts` 仅在 SANDBOX/TEST 选择 Mock；Live Adapter 位于另一套 `CardService` | `/api/v1/cards`、Admin、Swagger 和自动化测试统一经过一个 Provider Port；明确废弃或隔离兼容/skeleton 路径 |
| T-UAT-P0-03 | 钱包 `/api/v1/cards` 接入 Thredd UAT | Prime Wallet 正式数据边界依赖 `/api/v1/cards`；当前即使启用 `THREDD_MODE=UAT` 也不会走真实 Adapter | 完成创建、查询、激活、冻结/解冻、余额、限额、替换、续卡等端到端 UAT 路由和租户/环境绑定 |
| T-UAT-P0-04 | 实现 Live 卡交易 Provider | `card-transaction-provider.module.ts` 对 `THREDD/UAT/PRODUCTION` 返回 `LIVE_SCHEMA_UNAVAILABLE` | 决定 Thredd feed 或本地事件投影作为真源；冻结 DTO、分页/游标契约并完成 UAT 查询 |
| T-UAT-P0-05 | Webhook/EDS 支持 UAT | Webhook tenant 查询及 Handler 只接受 SANDBOX/TEST；当前要求自定义 ID、Tenant、Timestamp、Signature 头和 HMAC | 按 Thredd 客户专属 EDS 规范实现 UAT 鉴权、来源识别、租户映射、重放防护和幂等；用官方样例及真实回调验证 |
| T-UAT-P0-06 | 统一 OAuth/启动配置契约 | 环境校验和 health 要求 `THREDD_CLIENT_SECRET`，实际 Token 流程使用 KID、签名私钥和 private-key JWT | 根据 Thredd 实际模式统一 env validation、auth、health、readiness、模板和 Runbook；服务可在无歧义配置下启动 |
| T-UAT-P0-07 | 建立可信 Thredd readiness | 当前 health 只检查 Base URL、Client ID、Client Secret；证书加载器不证明有效期、链或密钥匹配 | readiness 校验 Token URL、Scope、Region、KID、签名密钥、mTLS cert/key/CA、Card Product、Webhook 配置，并提供不泄密的只读探针 |
| T-UAT-P0-08 | 开通 Prime Wallet UAT 业务门禁 | 前端类型包含 UAT，但 Card、Transactions、Balance、Wallet、KYC、Transfer、Asset Catalog 等只允许 SANDBOX/TEST | 明确 UAT 产品范围；所有纳入 UAT 的读写路径允许精确 UAT session/runtime 配对并保持 fail-closed |
| T-UAT-P0-09 | 建立 Prime Wallet UAT 发布与 readiness | `prime-wallet-readiness.ts` 和部署验证脚本只接受 SANDBOX/TEST；无 UAT workflow/Wrangler 配置 | 独立 UAT 前端项目、域名、变量和流水线；readiness 验证 UAT 身份、构建 SHA、后端目标和非生产属性 |
| T-UAT-P0-10 | 冻结双仓 RC 与部署身份 | 后端历史报告使用 `f84e60a`，前端已前移到 `33d70fa`；部署镜像与配置快照未冻结 | 记录 Backend SHA、Wallet SHA、镜像 digest、Railway/Cloudflare Deployment ID、数据库版本和脱敏配置哈希 |

## 5. P1：首次真实联调前应关闭

| 编号 | 差距 | 要求 |
|---|---|---|
| T-UAT-P1-01 | 官方认证模式未最终确认 | 确认预注册 Client 或 DCR；确认 SSA、Initial Access Token、App ID、Organisation ID 的适用性 |
| T-UAT-P1-02 | mTLS 完整性预检不足 | 校验证书解析、有效期、Issuer/Subject、链完整性、证书/私钥匹配、指纹、SNI/服务端验证；不得把 SAN 作为客户端证书必然条件 |
| T-UAT-P1-03 | 出站主机锚定不足 | Token、DCR、API Hub/Business API 目标使用明确的官方 UAT hostname allowlist，禁止把认证材料发送到任意 HTTPS 主机 |
| T-UAT-P1-04 | 传输错误诊断不足 | 在不泄密前提下区分 DNS、TCP、TLS、Timeout、HTTP、OAuth、Schema 错误，并记录 correlation/trace ID |
| T-UAT-P1-05 | 客户专属响应契约未冻结 | 用客户专属 Schema、Collection 和真实样例建立严格 DTO/契约测试；不得依赖大量可选字段和任意扩展字段 |
| T-UAT-P1-06 | 非法余额静默降级 | `ThreddAdapter.minor()` 对非法值返回 `0n`；UAT 应 fail-closed，避免协议错误被记成真实零余额 |
| T-UAT-P1-07 | Programme 参数未冻结 | 确认 X-Region、Programme/Institution、Card Product、BIN、币种、卡类型、Usage/Velocity Group、状态码和实体卡地址模式 |
| T-UAT-P1-08 | 交易查询参数未确认 | 确认官方接口是否支持当前 `cursor/limit`；如不支持，使用官方日期范围并由 FastLink 本地分页 |
| T-UAT-P1-09 | DCR 运维边界过宽 | DCR 改为受控、一次性的 onboarding 操作，不得在普通启动或常规管理入口触发 |
| T-UAT-P1-10 | UAT 出站 IP 未闭环 | UAT service 建立后取得实际静态出口 IP，提交 Thredd allowlist，并保留双方确认与连通性证据 |

## 6. P2：验收、证据与长期运维差距

- 建立证书到期监控、提前告警、双证书切换、吊销、回滚和演练记录。
- 分离并管理 OAuth signing key 与 mTLS transport key 的 Owner、权限、版本和轮换周期。
- Webhook 租户映射从单一环境变量演进为受审计的 Programme 配置，支持多租户和多 Programme。
- CI 增加无真实密钥的 UAT 配置契约启动测试；真实 Secret 不进入 CI artifact。
- 修正文档中把 Mock 称为 “UAT Ready” 的口径，统一使用 `MOCK PASS`、`READY TO TEST`、`UAT PASS` 三个等级。
- 为 Provider 成功但本地提交失败、Webhook 延迟/乱序/重复、401 刷新、超时和恢复建立 Runbook。
- 正式 RC 必须从干净、可追踪的双仓基线发布；禁止将无关未提交修改带入证据包。

## 7. 凭据包接收核对表

仅有“用户名/客户端凭据 + mTLS 证书”通常不足。接收时应逐项确认：

### 7.1 OAuth 与 API

- UAT API Business Base URL、API Hub URL、Token URL、适用时的 DCR URL；
- Client ID、KID；适用时的 App ID、Organisation ID；
- 预注册或 DCR 模式；适用时的 SSA 与 DCR Initial Access Token；
- OAuth 签名私钥，或 FastLink 生成密钥并向 Thredd 登记公钥的流程；
- OAuth Scope 精确清单，禁止未经确认继续使用默认 `ws`；
- X-Region 及官方 hostname/证书链说明。

### 7.2 mTLS

- 客户端证书及对应私钥；
- 中间 CA/完整客户端证书链；
- 私钥口令（如有）；
- Not Before、Not After、SHA-256 指纹、序列号和轮换日期；
- 证书用途、Thredd 登记/信任状态、撤销联系人和替换窗口。

### 7.3 Programme 与 Cards

- Programme Manager、Institution、Programme 标识；
- Card Product/Product Code、BIN、币种、地区与卡类型；
- 冻结、停用、关闭等状态码；
- Usage Group、Velocity Group；
- Physical Card 使用 `ADDRESS` 或 `FULFILMENT`；
- UAT 测试持卡人规则、地址规则、测试资金和允许场景；
- PIN/CVV 权限、查看/更新规则和合规限制。

### 7.4 Webhook/EDS

- 公网回调 URL 登记流程；
- 官方鉴权方法、签名算法、请求头、证书/来源 IP 规则；
- 时间戳容差、重放窗口、响应码与重试策略；
- Tenant/Programme 识别字段；
- Event 103、112，以及授权、清算、结算、冲正、退款样例。

### 7.5 治理

- 凭据 Owner、批准的存储位置、访问者、创建/过期时间和版本；
- Rotation Due、吊销责任人、紧急替换与回滚 Runbook；
- Thredd UAT 支持联系人、升级路径和官方验收标准。

**任何私钥、证书正文、Client Secret、SSA、Token、PIN、CVV 或 PAN 均不得粘贴到聊天、Git、PR、工单正文、截图或日志。** 优先使用批准的 Secret Manager 或 Railway sealed variables；证书可采用 Base64 Secret 注入，但 Base64 不是加密。

## 8. 首次联调的执行顺序与 Gate

### Gate A — PRE-CREDENTIAL

1. 关闭 T-UAT-P0-01 至 P0-10；
2. 冻结双仓 RC、部署拓扑和配置契约；
3. 获得 Thredd 客户专属参数及 allowlist 要求；
4. 完成 Secret Inventory、Owner 和回滚 Runbook。

通过后状态可改为：`READY TO RECEIVE/INJECT CREDENTIALS`。

### Gate B — CREDENTIAL VALIDATION

1. 在批准的 Secret Manager 中接收材料；
2. 离线检查证书解析、有效期、链、证书/私钥匹配和指纹；
3. 在独立 UAT 环境注入 Secret；
4. 执行 DNS/TCP/TLS 探针；
5. 按官方模式执行 DCR/SSA（如适用）、OAuth Token 和只读 Cards API。

通过后状态可改为：`READY TO TEST`。仅配置检查通过不得改为 `UAT PASS`。

### Gate C — BUSINESS UAT

按风险从低到高执行：卡产品/卡查询、虚拟卡、实体卡、激活、冻结/解冻、Balance、PIN/CVV、Replace/Renew、Transaction Feed、Event 103、Event 112、重复/乱序事件、超时/401、恢复和对账。

### Gate D — UAT PASS

所有场景、负向测试、财务平衡、恢复与审计证据齐全，方可将 Gate 改为 `UAT PASS`。

## 9. 正式 UAT 证据最低要求

每个场景至少保存：

- FastLink Trace ID、时间戳、操作人和环境；
- 脱敏请求/响应、HTTP 状态码、耗时；
- Thredd correlation/reference ID；
- Provider operation 与 IdempotencyKey；
- Webhook notification ID、接收时间、签名结果、重放/重复处理结果；
- Card、CardTransaction、WalletOperation 状态变化；
- Journal 借贷平衡、TreasuryPosition、Settlement 与 AuditLog；
- Backend/Wallet SHA、镜像 digest、Deployment ID、数据库版本；
- 证书 SHA-256 指纹和有效期，不保存证书正文或私钥。

必须覆盖以下最低场景：

1. OAuth + mTLS；
2. 只读 Cards API；
3. 虚拟卡与实体卡创建；
4. 激活、冻结、解冻；
5. Balance；
6. PIN/CVV 不落库、不进日志并返回 `no-store`；
7. Replace、Renew；
8. Transaction Feed；
9. Event 103；
10. Event 112 的授权、清算、结算、冲正、退款；
11. 重复、乱序和延迟 Webhook；
12. Provider 超时、429/5xx、401 刷新；
13. Provider 成功但本地提交失败后的恢复；
14. 跨租户、跨环境拒绝；
15. 对账及 Trial Balance 平衡；
16. 证书/密钥轮换与旧材料拒绝。

## 10. 测试与复查记录

- 后端既有材料记录：Thredd/Webhook/Readiness 16 个测试套件、181 项测试通过。该结果证明代码骨架和 Mock/契约行为，不代表官方 UAT。
- 本次 Prime Wallet 实跑：Bun 74 项通过，Node deployment contract 7 项通过，合计 81/81。
- Prime Wallet 测试同时证明其当前设计只接受 SANDBOX/TEST，并会对 UAT fail-closed；这是当前缺口的实证，不是 UAT 通过证据。
- 本次未修改 Backend、Railway、Cloudflare 或 Thredd 配置，未运行外部探针，未接触 Secret。

## 11. 最终裁决

当前状态应保持：

> **技术框架基本具备；管理端 Thredd 链路接近联调；钱包主卡链路、Live 交易、Webhook、OAuth/readiness 契约、Prime Wallet UAT 门禁及独立 UAT 环境仍存在硬阻塞。**

> **Gate：`UAT ENTRY BLOCKED`。在 T-UAT-P0-01 至 T-UAT-P0-10 全部关闭并完成凭据包核对前，不得直接注入官方凭据开测。**

## 附录 A：主要代码证据

### Backend `origin/dev=f84e60a`

- `/Users/ck/Downloads/fastlik-backend/src/cards/cards.module.ts`
- `/Users/ck/Downloads/fastlik-backend/src/card-service/card-service.module.ts`
- `/Users/ck/Downloads/fastlik-backend/src/cards/providers/card-transaction-provider.module.ts`
- `/Users/ck/Downloads/fastlik-backend/src/common/config/env.validation.ts`
- `/Users/ck/Downloads/fastlik-backend/src/health/health.controller.ts`
- `/Users/ck/Downloads/fastlik-backend/src/webhooks/webhooks.controller.ts`
- `/Users/ck/Downloads/fastlik-backend/src/webhooks/webhooks.service.ts`
- `/Users/ck/Downloads/fastlik-backend/src/webhooks/thredd-event.handler.ts`
- `/Users/ck/Downloads/fastlik-backend/src/modules/thredd/auth/thredd-auth.service.ts`
- `/Users/ck/Downloads/fastlik-backend/src/modules/thredd/auth/certificate-loader.service.ts`
- `/Users/ck/Downloads/fastlik-backend/src/modules/thredd/auth/thredd-http.client.ts`
- `/Users/ck/Downloads/fastlik-backend/src/modules/thredd/adapter/thredd.adapter.ts`
- `/Users/ck/Downloads/fastlik-backend/src/phase2/card-provider/thredd-adapter.skeleton.ts`

### Prime Wallet `origin/dev=33d70fa`

- `src/lib/backend-api.ts`
- `src/lib/prime-wallet-readiness.ts`
- `src/lib/kyc-status-state.ts`
- `src/lib/fx-quote-contract.ts`
- `scripts/verify-prime-wallet-readiness.mjs`
- `.github/workflows/deploy-cloudflare-dev.yml`
- `.github/workflows/deploy-cloudflare-test.yml`
- `docs/FASTLINK_WALLET_RUNTIME.md`
