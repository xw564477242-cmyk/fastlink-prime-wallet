# 前端模块详情档案（L2）

> 配套 [INDEX.md](../INDEX.md)。本文件按业务域记录已有前端模块、伴随测试与复用约束。
> 状态口径见 INDEX 第 0 节；"已实现·含测试"不等于"已联调验收"，验收结论以总控基线与 audit-evidence 为准。

## 测试命名约定

| 后缀 | 类型 | 说明 |
| --- | --- | --- |
| `*.test.ts` / `*.test.tsx` | 单元 / 挂载测试 | `bun test` 本地可跑 |
| `*-adversarial.test.ts` | 对抗测试 | 异常输入、越界、非法报文防护 |
| `*.integration.ts` | 集成测试 | 连真实 SANDBOX/TEST 环境，需环境与额度 |
| `*.mounted-*.test.tsx` | 页面挂载测试 | 挂到路由组件上的行为验证 |

状态模块的统一模式：`State 类型 + initial + reducer + view/scopeKey + Action 类型`；`hooks/` 下对应 hook 负责接后端 API、会话与挂载，纯状态逻辑留在 `lib/`。

---

## 1. 公共底座与运行时

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/backend-api.ts` | API 客户端基底：运行时解析、错误元信息保留、取消标记、`BackendApiError`、buildSha 冻结 | `backend-api.test.ts` | 公共配置解析与错误包装勿随意改；原有余额等式、精度、适配、请求锁未在底座工单改动 |
| `lib/frontend-runtime.ts` | 前端运行时解析（API URL / 环境） | `frontend-request.test.ts` | 环境白名单见运行时契约 |
| `lib/frontend-request.ts` | 请求层公共能力 | `frontend-request.test.ts` | — |
| `lib/utils.ts` | 通用工具（格式等） | — | 先复用，勿重复造 |
| `lib/i18n.tsx` | 国际化入口 | — | — |
| `components/FrontendScope.tsx` | 前端作用域挂载（含测试夹具） | `FrontendScope.test.tsx` | 根公共层挂载，新增全局 Provider 先确认是否已在此层 |
| `components/MobileShell.tsx` | 移动端外壳布局 | — | 保留 Lovable 蓝图布局约束 |
| `components/ActionModal.tsx` | 动作弹窗基础件 | — | 基于 `ui/dialog`，业务动作弹窗优先复用 |
| `components/UnavailableFeature.tsx` | 不可用特性占位 | — | — |

## 2. 会话与鉴权

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/backend-session.tsx` | 会话状态与 Provider | `backend-session.test.tsx` | 会话代次级缓存；勿回退到旧路由级 QueryClient |
| `lib/backend-session-policy.ts` | 会话失效策略 | `backend-session-policy.test.ts` | 失效原因枚举：`EXPLICIT_401` / `EXPIRED` / `REVOKED` / `DISABLED` / `ENVIRONMENT_MISMATCH`；401 映射 `EXPLICIT_401` |

> Bearer 与 Cookie 为历史保留差异，见 `docs/environment/FRONTEND-BASELINE.md` 第 6 节，未裁决前不统一改写。

## 3. 钱包余额与资产

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/home-wallet-balance-state.ts` | 首页余额状态（读取许可、scopeKey、view、reducer） | `home-wallet-balance-state.test.ts` | 余额等式 `available + pending = ledger` 为既有前端契约；B04 口径待裁决，勿直接改写校验 |
| `hooks/use-home-wallet-balances.ts` | 首页余额 Hook | `use-home-wallet-balances.test.tsx` | — |
| `lib/wallet-balance-summary-adversarial.test.ts` | 余额汇总对抗测试 | 自身 | 改动余额汇总必须同步更新此对抗集 |
| `lib/digital-asset-state.ts` | 数字资产状态 | `digital-asset-state.test.ts` | — |
| `hooks/use-digital-asset-history.ts` | 数字资产历史 Hook | `use-digital-asset-history.test.tsx` | — |
| `lib/wallet-digital-assets-adversarial.test.ts` | 数字资产对抗测试 | 自身 | — |

## 4. 钱包流水与操作记录

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/wallet-operation-state.ts` | 操作列表状态（requestKey、viewForScope、reducer、错误信息） | `wallet-operation-state.test.ts` | — |
| `lib/wallet-operation-detail-state.ts` | 操作详情状态 | `wallet-operation-detail-state.test.ts` | — |
| `lib/wallet-transaction-state.ts` | 钱包交易状态 | — | — |
| `lib/wallet-transaction-filter-adversarial.test.ts` | 筛选对抗 | 自身 | — |
| `lib/wallet-transaction-refresh-adversarial.test.ts` | 刷新对抗 | 自身 | — |
| `lib/wallet-transaction-selection-state.ts` / `*-adversarial.test.ts` | 选择态与对抗 | 自身 | — |
| `lib/wallet-transaction-detail-state.ts` / `-refresh-adversarial.test.ts` | 详情与刷新对抗 | 自身 | — |
| `hooks/use-wallet-operations.ts` | 操作列表 Hook | `use-wallet-operations.test.tsx` | — |
| `hooks/use-wallet-account-history.ts` | 账户历史 Hook | `use-wallet-account-history.test.tsx` | — |
| `hooks/use-wallet-transaction-detail.ts` / `-refresh.tsx` | 详情与刷新 Hook | 对应测试 | — |

## 5. 卡片域

### 5.1 列表 / 读取

| 文件 | 职责 | 伴随测试 |
| --- | --- | --- |
| `lib/card-list-state.ts` | 卡片列表状态（scopeReady、view、reducer） | `card-list-state.test.ts` |
| `lib/card-balance-state.ts` | 卡片余额状态 | `card-balance-state.test.ts` |
| `lib/card-action-state.ts` | 卡片动作通用状态 | `card-action-state.test.ts` |
| `lib/card-timeline-state.ts` | 卡片时间线分页状态 | `card-timeline-state.test.ts` |
| `lib/card-transaction-state.ts` | 卡片交易列表状态 | `card-transaction-state.test.ts` |
| `lib/card-transaction-detail-state.ts` | 卡片交易详情状态 | `card-transaction-detail-state.test.ts` |
| `lib/card-transaction-history.integration.ts` | 卡片历史集成测试 | 集成（SANDBOX/TEST） |
| `lib/card-transaction-pagination-adversarial.test.ts` | 分页对抗 | 自身 |
| `lib/card-read-adversarial.test.ts` | 读取对抗 | 自身 |
| `hooks/use-card-list-pages.ts` | 列表分页 Hook | — |
| `hooks/use-card-balance.ts` | 余额 Hook | — |
| `hooks/use-card-timeline-pages.ts` | 时间线 Hook | `use-card-timeline-pages.test.tsx` |
| `hooks/use-card-transaction-pages.ts` / `-detail.tsx` | 交易分页 / 详情 Hook | 对应测试 |

### 5.2 卡片动作（变更类）

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/card-activation-state.ts` | 激活状态 | `card-activation-adversarial.test.ts` | 激活流程含对抗校验 |
| `lib/card-limits-state.ts` | 限额读取状态 | `card-limits-state.test.ts` | — |
| `lib/card-limits-mutation-state.ts` | 限额变更状态 | `card-limits-mutation-adversarial.test.ts` | 变更类走 mutation gate |
| `lib/card-status-mutation-state.ts` | 冻结 / 解冻状态 | `card-status-mutation-adversarial.test.ts` | — |
| `lib/card-renew-state.ts` | 续卡状态 | `card-renew-adversarial.test.ts` | — |
| `lib/card-replace-state.ts` | 换卡状态 | `card-replace-adversarial.test.ts` | — |
| `lib/virtual-card-create-state.ts` | 虚拟卡创建状态 | `virtual-card-create-adversarial.test.ts` | — |
| `hooks/use-card-activation.ts` / `-limits.ts` / `-limits-mutation.ts` / `-status-mutation.ts` / `-renew.ts` / `-replace.ts` / `-virtual-card-create.ts` | 对应动作 Hook | 部分经 routes 挂载测试 | 变更类动作不得绕过 gate 直接提交 |

> 卡片相关页面挂载测试集中在 `src/routes/-cards.mounted-activation.test.tsx`、`-cards.mounted-virtual-create.test.tsx`；部分 B/C/D/E 页面实施在 DEV-UI-001 阻塞范围内，开工先核对 B01–B04 是否已解除。

## 6. 兑换 FX 报价

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/fx-quote-contract.ts` | FX 报价契约：路径 `/v1/wallet/fx/quotes`、JSON 上限 4096 字节、报价有效期 15 分钟、环境白名单 SANDBOX/TEST、输入归一化、`FxQuoteContractError` | `fx-quote-adversarial.test.ts` | 契约常量（路径 / 上限 / 有效期）集中在此，新增报价字段先改契约 |
| `lib/fx-quote-state.ts` | 报价状态 | — | — |
| `hooks/use-fx-quote.ts` | 报价 Hook | — | — |
| `routes/convert.tsx` | 兑换页 | `-convert.mounted-quote.test.tsx` | — |

## 7. 内部转账

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/wallet-transfer-account-state.ts` | 转账账户状态 | `wallet-transfer-account-state.test.ts` | — |
| `lib/wallet-transfer-mutation-state.ts` | 转账变更 gate / retry / ticket / state | `wallet-transfer-mutation-adversarial.test.ts` | 变更走 mutation gate，ticket 机制保留 |
| `lib/wallet-transfer-status-refresh-state.ts` | 转账状态刷新 | `wallet-transfer-status-refresh-adversarial.test.ts`、`wallet-transfer-status-refresh.integration.ts` | 集成连环境 |
| `lib/wallet-transfer-consumer.integration.ts` | 转账消费方集成 | 集成 | — |
| `hooks/use-wallet-transfer-accounts.ts` / `-mutation.ts` / `-status-refresh.ts` | 账户 / 变更 / 刷新 Hook | `use-wallet-transfer-accounts.test.tsx` | — |
| `routes/transfer.tsx` | 转账页 | `transfer.mounted-safety.test.tsx` | — |

## 8. KYC 状态

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/kyc-status-state.ts` | KYC 状态快照与运行时校验；状态枚举 `PENDING / APPROVED / REJECTED`；`KycStatusReadError` | `kyc-status-state.test.ts` | 环境校验 `isKycStatusEnvironment` |
| `hooks/use-kyc-status.ts` | 状态轮询 Hook | `use-kyc-status.test.tsx` | — |
| `routes/kyc.tsx` | KYC 页 | 挂载脚本见 package.json | — |

## 9. 就绪探针与错误处理

| 文件 | 职责 | 伴随测试 | 复用约束 |
| --- | --- | --- | --- |
| `lib/prime-wallet-readiness.ts` | `/readyz` 就绪探针：仅 SANDBOX/TEST；buildSha 须为 40 位 hex；禁止查询串 / hash；安全响应头 | `prime-wallet-readiness.test.ts` | 服务名 `fastlink-prime-wallet`；探测路径与方法约束勿放宽 |
| `lib/public-errors.ts` | 公共错误队列 / 分类 | `public-errors.test.ts` | — |
| `lib/error-capture.ts` | 错误捕获 | — | — |
| `lib/error-page.ts` | 整页错误组件 | — | — |
| `lib/lovable-error-reporting.ts` | Lovable 错误上报 | — | 与 Lovable 集成相关，保留 |
| `components/PublicErrorProvider.tsx` | 公共错误 Provider | — | 根层挂载，全局异常入口以此为准（B02 解除前勿另建全局弹窗） |

## 10. UI 控件库

- `components/ui/`：48 个 shadcn/ui 基础控件（button、dialog、sheet、table、form、select、pagination 等）。
- 直接复用，不要在业务目录重造同类基础控件；需要新变体先查 `ui/` 是否已有。
- 视觉变量与组件调用示例见 `docs/environment/FRONTEND-BASELINE.md` 第 3 节。

---

## 待补充

- 各模块最近一次联调 / 验收证据链接（工单号、SHA、audit-evidence 文件）：待对照治理基线逐条回填。
- 后端契约 / DTO / 迁移 / RLS 模板清单：见 [backend-contracts.md](backend-contracts.md)（已建档，基线一致性待核对）。
- `~/Documents/ChatGPT/SaaS金融平台/` 候选目录状态：分类见 [INDEX.md](../INDEX.md) 第 5 节 L3；并入 / 废弃以治理总表为准。
