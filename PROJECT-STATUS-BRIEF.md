# FastLink 项目极简基线
> 完整证据见本地《FastLink-项目现状总表-资料库补更新版.pdf》，本文件仅作会话快速上下文，不加载全量文档以节约token。

1. 当前阶段：DEV底座开发完成，资金相关功能默认关闭；Thredd UAT联调、Cregis真实资金链路为当前P0级阻塞项。
2. 关键版本快照
   - DEV前端提交：ec29d29；Cloudflare DEV发布版本：57a0a62b
   - DEV后端镜像digest：50ab96ed24786facf746a1fb03486ba949bc2697b26cb372bf2395a1a76ea633
3. 代码仓库：6个原始业务仓库 + fastlink-recovery-archive私有归档库
4. 环境晋升规则：DEV → TEST → UAT → 生产，严格逐级晋升，禁止跨环境发布。
5. 核心待补齐缺口
   - 数据库完整RLS/函数级权限验收
   - Thredd官方UAT全链路联调
   - Cregis充值-入账-结算-对账真实资金闭环
   - 历史bundle脱敏与完整归档
6. 待决策项
   - 对外正式入口选型
   - Admin后台采用fastlik-Admin还是SaaS Hub
   - 全量备份策略与灾备方案
   - 密钥分级保管方案
7. 规则引用：详见同目录 AGENTS.md
