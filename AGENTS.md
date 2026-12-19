<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## 成果复用与索引加载契约（开工强制）

1. **开工顺序**：① 先读 `docs/assets/governance-snapshot.md`（治理轻量快照：阶段、基线版本、P0、下一顺序），需核对细节再回权威治理摘要 `~/Developer/FastLink/fastlink-prime-wallet/docs/governance/baseline/PROJECT-STATUS-SUMMARY.md` → ② 读本仓 `docs/INDEX.md`（代码资产索引）→ ③ 按工单命中的模块读 `docs/assets/` 对应详情 → ④ 最后才看源码。未读快照与索引前不得开工写码。
2. **禁止重写已有资产**：索引中标注"已实现·含测试"或"底座已交付·待联调"的模块，先复用、核对状态与伴随测试，不得另造平行实现；候选 / 废弃目录不得当基线重做。复用前核对基线 SHA 与验收证据。
3. **闭环回写**：工单闭环时，治理总表 / 基线按既有治理流程回写；同时必须在 `docs/INDEX.md` 追加或更新对应代码资产条目（状态、路径、复用约束、证据：工单号 / SHA / 文件）。新成果未进索引，下一轮仍可能被重复开发。
4. **反查优先**：动手前先用 Glob / Grep 按关键词在 `src/` 与 `docs/` 反查已有实现与历史结论；索引先给方向，不通读全仓。L2 详情档案按需读取，L3 会话记录 / 旧候选目录不主动加载。
5. **阻塞先核对**：开工涉及卡片页面、余额口径、全局异常、环境切换前，先查 `docs/INDEX.md` 第 3 节阻塞清单（B01–B04）是否已解除；未裁决前不得自行改写既有契约。

## 双Agent协作规范
### 角色分工
#### ChatGPT（总控/设计评审端）
- 职责：需求拆解、输出标准化工单、架构设计、测试用例设计、代码评审、风险评估、更新项目基线。
- 禁止：直接输出完整业务代码、操作本地文件、生成密钥明文、绕过流程下达部署指令。

#### Codex（代码执行端）
- 职责：按工单编码、单元测试、Git操作、本地构建、冒烟验证、文件SHA校验、执行脚本。
- 禁止：自行扩大需求范围、跳过评审合并PR、私自修改生产配置、硬编码密钥。

### 强制流程（一步不跳）
工单输出 → Codex接收确认 → 开发自测 → 提交PR附自测报告 → ChatGPT评审 → 评审通过合并dev → 部署+冒烟验证 → 工单闭环、更新基线。
紧急故障例外：必须记录原因+回补计划，48小时内补齐流程。

### 五级强制门禁
| 门禁节点 | 准入条件 | 必须交付物 | 责任人 | 不通过后果 |
|---|---|---|---|---|
| 1. 需求门禁 | 需求清晰、有验收标准、有优先级 | 标准化工单 | ChatGPT（总控） | 不允许开工开发 |
| 2. 提交门禁 | 本地自测通过、符合提交规范、在工单范围内 | PR+自测报告+改动说明 | Codex（执行） | 不触发评审 |
| 3. 合并门禁 | 代码评审通过、单元测试通过、无敏感信息、无越权改动 | 评审通过意见书 | ChatGPT（总控） | 不允许合并到dev分支 |
| 4. 发布门禁 | SHA校验一致、冒烟测试通过、变更影响评估通过 | 发布校验报告+冒烟报告 | Codex（执行） | 不允许部署到对应环境 |
| 5. 验收门禁 | 功能符合需求、测试用例全过、文档同步更新 | 验收报告+资产更新记录 | 双方共同 | 不允许工单闭环 |

### 质量红线
1. 资金/状态机改动必须附带一致性校验逻辑。
2. 多租户改动必须校验RLS跨租户穿透风险。
3. 禁止硬编码密钥，全部使用环境变量。
4. PR门禁：自测通过、单元测试通过、敏感扫描无命中、在工单范围内。

### Git规范
- 提交格式：`[FL-XXX] 模块：简短描述`
- 分支层级：main(生产) → uat → test → dev
- 功能分支命名：`feature/FL-工单号-简述`

### HANDOFF交接摘要固定格式
```markdown
【HANDOFF交接摘要】
✅已完成：
⚠️未改动/保留原样：
🚧遗留阻塞/待决策：
📌下一任务仅需读取文件：
```
