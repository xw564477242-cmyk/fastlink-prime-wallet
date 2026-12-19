# FastLink 项目现状总表

## FastLink 项目导航

阅读入口整理时间：**2026-09-27 00:40（北京时间）**。本导航仅重排已有总表事实，没有重新扫描平台、刷新部署或修改系统。平台事实沿用2026-09-26的各项核查时间，DEV关键材料保全沿用2026-09-27第6.8节结果；各事实的原始来源、时间、SHA及未知项均保留在后文。旧章节中“镜像待校验”等历史表述，以**第6.8节已完成校验**为最新结论。

先记住两条已查清的DEV关系：

- **前端**：CF-A Prime DEV → 004独立源码`ec29d29`与原包 → 006发布证据 → Cloudflare版本`57a0a62b…`。主工作区当前分支、GitHub dev/main、Lovable编辑版本均不能自动视为这个线上版本。
- **后端**：Railway noble-kindness / development-A → GHCR镜像`50ab96…` → 023源码（`b337bc9`基准加15修改、44新增）→ Supabase `aegnraizywooctqxskme`。源码、镜像和关键证据已保全；业务数据库及凭据未纳入。

状态说明：**已核实在用**仅指已有证据确认参与当前开发/部署/连接或恢复链，不代表真实用户在使用或业务验收通过；**仍部署但用途待确认**指资源/发布存在，但业务角色或继续使用情况未确认；**历史材料**应保留溯源；**待核实**表示证据不足。一个资产可有不同层面的状态，不强行归为单一结论。

快捷阅读：[GitHub](#nav-github) · [Supabase](#nav-supabase) · [Cloudflare](#nav-cloudflare) · [Railway](#nav-railway) · [Lovable](#nav-lovable) · [本地与归档](#nav-local) · [需要你决定](#nav-decisions)。详细证据继续见后文第1–6章，恢复覆盖见第6.8节。

<a id="nav-github"></a>
### 导航一：GitHub——找源码、开发记录和发布日志

| 名称与入口 | 用途及关联 | 当前状态 | 今后去哪里 |
|---|---|---|---|
| [fastlink-prime-wallet](https://github.com/xw564477242-cmyk/fastlink-prime-wallet) | 新钱包源码；关联CF-A三个Prime入口、Lovable Wallet main同步、Railway业务API。 | 已核实在用（源码/编辑关联）；线上DEV为本地派生版本。 | 开发先查第6.6节ec29d29；普通分支/Actions见第1章，发布先核对目标环境。 |
| [fastlik-backend](https://github.com/xw564477242-cmyk/fastlik-backend) | 共享后台API；关联Railway DEV/TEST/生产/UAT、GHCR、Supabase及UAT Postgres。 | 已核实在用（四环境来源）；DEV是基准加本地额外改动。 | 开发/排障先按第4章找环境，再查第6.5节023源码与第6.1节构建材料。 |
| [fastlik-app](https://github.com/xw564477242-cmyk/fastlik-app) | 旧钱包，含钱包/卡/看板；关联CF-B Wallet及PR入口，同组Railway后台；另有GitHub Pages。 | 仍部署但用途待确认。 | 旧钱包问题查本库Actions和CF-B对应Worker；先确认调用方，保留历史。 |
| [fastlik-Admin](https://github.com/xw564477242-cmyk/fastlik-Admin) | 运营后台：用户/KYC、卡、交易、清算等；关联CF-B Admin、Railway API及GitHub Pages。 | 仍部署但用途待确认。 | 运营界面开发先看本库；与Lovable SaaS Hub的角色需你决定，勿默认已被替代。 |
| [fastlik-Website](https://github.com/xw564477242-cmyk/fastlik-Website) | 独立Website站点及API代理；关联CF-B Website和各环境Railway后台。 | 仍部署但用途待确认。 | 网站修改看本库/Actions；先确认它是正式官网、演示站还是其他入口。 |
| [fastlink-control-plane](https://github.com/xw564477242-cmyk/fastlink-control-plane) | 项目事实、任务、PRD、决策和自动化记录；不替代业务源码或运行后台。 | 历史材料；当前治理使用方式待核实。 | 查历史决策/工作流到这里；排业务故障仍回到对应应用和后台。 |
| [fastlink-recovery-archive（私有）](https://github.com/xw564477242-cmyk/fastlink-recovery-archive) | 新增恢复归档，不计入原六库；保存审查过的源码/补丁/证据，Release保存制品。 | 已核实在用（恢复材料）；已回下载校验。 | 恢复先读归档README及本表6.8；不是新开发主仓库。 |

六个原仓库默认分支均为main，但部署分支/源码各不相同。旧Wallet、Admin、Website、Control Plane的正式本地目录仍未定位；不能将其本地状态写成“干净”或“已推送”。旧站的额外入口：[旧Wallet GitHub Pages](https://xw564477242-cmyk.github.io/fastlik-app/)、[Admin GitHub Pages](https://xw564477242-cmyk.github.io/fastlik-Admin/)（仍部署但用途待确认；built不等于Cloudflare同步更新）。

<a id="nav-supabase"></a>
### 导航二：Supabase——找业务数据库及隔离边界

| 名称与入口 | 用途及关联 | 当前状态 | 今后去哪里 |
|---|---|---|---|
| [aegnraizywooctqxskme：DEV/TEST](https://supabase.com/dashboard/project/aegnraizywooctqxskme/settings/general) | Railway DEV使用public，TEST使用fastlink_test；新旧钱包、Admin、Website经后台间接连接。 | 已核实在用（后台配置与元数据）；组织归属、备份待核实。 | 排障到对应Railway环境核对连接，再看第2章权限证据；同项目逻辑隔离，不是独立两库。 |
| [xlfiafomdhmrlzvxbprk：生产](https://supabase.com/dashboard/project/xlfiafomdhmrlzvxbprk/settings/general) | 生产Railway服务使用的数据库。 | 已核实在用（配置/元数据）；真实业务及备份待核实。 | 生产数据/恢复问题需该项目管理与备份查看权限；不从RLS数量直接推断访问安全。 |
| [uhfncxzadawdtlhmurnw：SaaS Hub](https://supabase.com/dashboard/project/uhfncxzadawdtlhmurnw/settings/general) | Lovable SaaS Hub连接；四张public表；不能归为Railway DEV/TEST数据库。 | 待核实（连接存在，业务用途未证实）。 | 到Hub项目核对使用证据，再看数据库管理页；不默认它支撑正式Admin。 |
| [Wallet关联数据库：项目ref未知](https://lovable.dev/projects/cc264c85-ff17-48ff-9f3c-f2d8837f704a) | Lovable Wallet所连数据库有两张mock表；当前编辑源码未见Supabase客户端。 | 待核实；保留资源，不按表名断定废弃。 | 目前只能从Wallet编辑器数据库入口进入；项目直链、组织及实际使用仍缺证据。 |

管理范围仍不完整：连接器可见组织`Xw1134315560-wq's Org`项目列表为空，不能据此否定上述数据库存在或将它们归入该组织。Auth/Storage系统表存在不代表业务启用。DEV/TEST直接表级权限隔离已有证据，函数/视图/租户边界等完整隔离及备份恢复未验收。细节见第2章。

<a id="nav-cloudflare"></a>
### 导航三：Cloudflare——找用户页面、Worker和发布版本

账号入口：[CF-A：Prime账号](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers-and-pages)（Xw1134315560@gmail.com，3个Worker）；[CF-B：旧站点账号](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers-and-pages)（Adhesive Snowshoe，14个Worker）。下面“页面”是已记录的workers.dev地址，**本轮没有重新访问验证页面**；“管理”用于查版本、设置和发布记录。

| 名称与入口 | 用途及关联 | 当前状态 | 今后去哪里 |
|---|---|---|---|
| [fastlink-prime-wallet-dev](https://fastlink-prime-wallet-dev.xw1134315560.workers.dev) · [管理](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/services/fastlink-prime-wallet-dev/production/deployment-history) | 当前DEV新钱包；Prime 004/ec29d29 → DEV Railway → Supabase aegn…。 | 已核实在用（DEV部署链）；业务未验收。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-prime-wallet-test](https://fastlink-prime-wallet-test.xw1134315560.workers.dev) · [管理](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/services/fastlink-prime-wallet-test/production/deployment-history) | 新钱包测试入口；Prime/test → TEST Railway → Supabase aegn…/fastlink_test。 | 仍部署但用途待确认；配置归属TEST已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-prime-wallet](https://fastlink-prime-wallet.xw1134315560.workers.dev) · [管理](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/services/fastlink-prime-wallet/production/deployment-history) | 新钱包生产环境入口；Prime/main历史561df36 → 生产 Railway → Supabase xlf…。 | 仍部署但用途待确认；真实生产用户使用未知。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-admin-dev](https://fastlink-admin-dev.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-admin-dev/production/deployment-history) | 运营后台；fastlik-Admin → DEV Railway → Supabase aegn…。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-wallet-dev](https://fastlink-wallet-dev.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-wallet-dev/production/deployment-history) | 旧钱包；fastlik-app → DEV Railway → Supabase aegn…。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-website-dev](https://fastlink-website-dev.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-website-dev/production/deployment-history) | 独立网站；fastlik-Website → DEV Railway → Supabase aegn…。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-admin-test](https://fastlink-admin-test.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-admin-test/production/deployment-history) | 运营后台；fastlik-Admin → TEST Railway → Supabase aegn…/fastlink_test。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-wallet-test](https://fastlink-wallet-test.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-wallet-test/production/deployment-history) | 旧钱包；fastlik-app → TEST Railway → Supabase aegn…/fastlink_test。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-website-test](https://fastlink-website-test.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-website-test/production/deployment-history) | 独立网站；fastlik-Website → TEST Railway → Supabase aegn…/fastlink_test。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-admin](https://fastlink-admin.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-admin/production/deployment-history) | 运营后台；fastlik-Admin → 生产 Railway → Supabase xlf…。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-wallet](https://fastlink-wallet.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-wallet/production/deployment-history) | 旧钱包；fastlik-app → 生产 Railway → Supabase xlf…。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-website](https://fastlink-website.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-website/production/deployment-history) | 独立网站；fastlik-Website → 生产 Railway → Supabase xlf…。 | 仍部署但用途待确认；环境和发布来源已核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-prime-wallet-dev](https://fastlink-prime-wallet-dev.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-prime-wallet-dev/production/deployment-history) | 另一账号的旧Prime资源，不是CF-A当前DEV；源码发布链待核实 → DEV Railway → Supabase aegn…。 | 仍部署但用途待确认；应用环境声明未完整确认。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-wallet-pr-70-preview-test](https://fastlink-wallet-pr-70-preview-test.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-wallet-pr-70-preview-test/production/deployment-history) | PR70只读预览命名入口；fastlik-app（声明SHA存在） → TEST Railway → Supabase aegn…/fastlink_test。 | 仍部署但用途待确认；完整构建/分支链待核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-wallet-pr-70-dev](https://fastlink-wallet-pr-70-dev.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-wallet-pr-70-dev/production/deployment-history) | PR70命名入口，UPSTREAM另指向旧Wallet DEV；fastlik-app（声明SHA存在） → DEV Railway → Supabase aegn…。 | 仍部署但用途待确认；完整构建/分支链待核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-wallet-pr-69-dev](https://fastlink-wallet-pr-69-dev.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-wallet-pr-69-dev/production/deployment-history) | PR69命名入口，UPSTREAM另指向旧Wallet DEV；fastlik-app（声明SHA存在） → DEV Railway → Supabase aegn…。 | 仍部署但用途待确认；完整构建/分支链待核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |
| [fastlink-wallet-pr-48](https://fastlink-wallet-pr-48.adhesive-snowshoe.workers.dev) · [管理](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/fastlink-wallet-pr-48/production/deployment-history) | PR48命名入口，REQUEST_ORIGIN指向旧Wallet DEV但未证明是代理上游；fastlik-app（声明SHA存在） → DEV Railway → Supabase aegn…。 | 仍部署但用途待确认；完整构建/分支链待核实。 | 发布/排障先看此Worker的版本与配置，再回对应GitHub Actions/源码；详见第3章。 |

数据库与存储入口（两账号分别查，不能混用）：

| 名称与入口 | 用途及关联 | 当前状态 | 今后去哪里 |
|---|---|---|---|
| D1：[CF-A](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/d1) / [CF-B](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/d1) | 查Cloudflare内数据库/存储资源；目前未发现它们承载FastLink业务库。 | 待核实（完整使用范围）；已核实的页面结果：既有可见清单为空。 | 存储问题先核对具体绑定；当前主业务数据库入口是Supabase或Railway，勿在此创建替代库。 |
| KV：[CF-A](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/kv/namespaces) / [CF-B](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/kv/namespaces) | 查Cloudflare内数据库/存储资源；目前未发现它们承载FastLink业务库。 | 待核实（完整使用范围）；已核实的页面结果：命名空间为空。 | 存储问题先核对具体绑定；当前主业务数据库入口是Supabase或Railway，勿在此创建替代库。 |
| Hyperdrive：[CF-A](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/hyperdrive) / [CF-B](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/hyperdrive) | 查Cloudflare内数据库/存储资源；目前未发现它们承载FastLink业务库。 | 待核实（完整使用范围）；已核实的页面结果：未列出配置。 | 存储问题先核对具体绑定；当前主业务数据库入口是Supabase或Railway，勿在此创建替代库。 |
| Durable Objects：[CF-A](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/durable-objects) / [CF-B](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/durable-objects) | 查Cloudflare内数据库/存储资源；目前未发现它们承载FastLink业务库。 | 待核实（完整使用范围）；已核实的页面结果：尚未创建。 | 存储问题先核对具体绑定；当前主业务数据库入口是Supabase或Railway，勿在此创建替代库。 |
| Queues：[CF-A](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/workers/queues) / [CF-B](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/queues) | 查Cloudflare内数据库/存储资源；目前未发现它们承载FastLink业务库。 | 待核实（完整使用范围）；已核实的页面结果：清单为空。 | 存储问题先核对具体绑定；当前主业务数据库入口是Supabase或Railway，勿在此创建替代库。 |
| R2：[CF-A](https://dash.cloudflare.com/2e8bea79bb07cc0cd8f6edb028618dd7/r2/plans) / [CF-B](https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/r2/plans) | 查Cloudflare内数据库/存储资源；目前未发现它们承载FastLink业务库。 | 待核实（完整使用范围）；已核实的页面结果：显示需开通/订阅，未取得bucket清单。 | 存储问题先核对具体绑定；当前主业务数据库入口是Supabase或Railway，勿在此创建替代库。 |

两个账号均未列出独立Pages项目；账号域名清单为空，但全部Worker自定义路由仍未完整核实。资源存在、域名可打开、部署成功都不能单独证明仍有真实用户使用。

<a id="nav-railway"></a>
### 导航四：Railway——找运行中的后台、环境和数据库服务

| 名称与入口 | 用途及关联 | 当前状态 | 今后去哪里 |
|---|---|---|---|
| [noble-kindness / development-A / fastlink-backend-dev](https://railway.com/project/1392fc08-8b62-424d-a0e4-8b167e75bad0) | DEV后台；CF-A Prime DEV、CF-B DEV及部分PR入口指向它；GHCR50ab96… → Supabase aegn…。 | 已核实在用（DEV链）；SUCCESS、既有health 200，readiness整体blocked。 | 排DEV故障先选development-A服务，看部署/生效配置；源码找023，镜像看6.8。 |
| [noble-kindness / test / fastlink-backend-test](https://railway.com/project/1392fc08-8b62-424d-a0e4-8b167e75bad0) | 测试后台；前端各TEST入口 → feature/sanlx-readonly-fixture /1cb52b3 → aegn…/fastlink_test。 | 已核实在用（TEST连接）；业务用途/验收待确认。 | 选test环境查部署；不能按GitHub test分支推断实际线上提交。 |
| [noble-kindness / test / Postgres](https://railway.com/project/1392fc08-8b62-424d-a0e4-8b167e75bad0) | 独立Postgres服务仍部署；当前TEST后台配置并不连接它。 | 仍部署但用途待确认。 | 找服务ID 2c4b213c…；先确认使用方/保留目的，不能据此删库。 |
| [noble-kindness / production / exquisite-surprise](https://railway.com/project/1392fc08-8b62-424d-a0e4-8b167e75bad0) | 生产后台；各生产前端 → backend/main历史74e5be0 → Supabase xlf…。 | 已核实在用（生产连接）；真实业务验收未知。 | 选production查实际部署，切勿把最新main自动视为线上。 |
| [fastlink-backend-uat / UAT / backend](https://railway.com/project/e054e776-f835-44bd-bb73-60c1934ea892) | Thredd等UAT准备环境；backend/dev b337bc9 → 同环境Railway Postgres；独立前端未找到。 | 仍部署但用途待确认（UAT业务使用）；环境/连接已核实。 | UAT排障查服务56e65dc8…；GIT_COMMIT_SHA配置与部署SHA不一致仍待解释。 |
| [fastlink-backend-uat / UAT / Postgres](https://railway.com/project/e054e776-f835-44bd-bb73-60c1934ea892) | UAT后台实际配置引用的独立数据库；不是历史规划里的独立Supabase。 | 已核实在用（UAT数据库连接）；备份/恢复待核实。 | 数据库入口服务66dda7d0…；卷存在不等于已有备份。 |
| [fastlink-backend-uat / production空环境](https://railway.com/project/e054e776-f835-44bd-bb73-60c1934ea892) | 已有环境，无服务部署证据。 | 待核实（保留目的）。 | 仅查看环境用途；未决定前保持原样。 |
| [refreshing-courage / production](https://railway.com/project/983c5b70-e94a-49ee-a4a8-717205eec75d) | 第三个项目，服务列表为空。 | 待核实（历史空项目）。 | 确认原计划或归属即可，不自行创建、迁移或删除资源。 |

上述链接打开项目后，需手动选择表内环境/服务；不是向生产默认环境下发操作。**部署SUCCESS ≠ 健康检查通过 ≠ 业务验收通过**，三者分别看第4章。

<a id="nav-lovable"></a>
### 导航五：Lovable——找编辑器、设计资产和独立发布页

| 名称与入口 | 用途及关联 | 当前状态 | 今后去哪里 |
|---|---|---|---|
| [FastLink Wallet编辑器](https://lovable.dev/projects/cc264c85-ff17-48ff-9f3c-f2d8837f704a) · [发布页](https://fastlink-prime-wallet.lovable.app) · [预览](https://id-preview--cc264c85-ff17-48ff-9f3c-f2d8837f704a.lovable.app) | 关联Prime/main并同步；编辑源码e8ccb6a；有独立Supabase连接但当前编辑源码未见客户端。 | 已核实在用（Git编辑同步）；发布页仍部署但用途待确认，运行时API未知。 | 设计/编辑查此项目；当前DEV恢复仍看004/ec29d29，不拿编辑器预览替代线上证据。 |
| [FastLink SaaS Hub编辑器](https://lovable.dev/projects/2d477529-f2d4-4ccd-8340-ac0b159e489b) · [发布页](https://fastlink-zenith.lovable.app) · [预览](https://id-preview--2d477529-f2d4-4ccd-8340-ac0b159e489b.lovable.app) | 多租户Admin界面设计；与fastlik-Admin范围重叠；未连GitHub；数据库uhfn…；当前登录源码是预览占位。 | 仍部署但用途待确认；不是已核实接入业务的Admin后台。 | 页面/设计参考到这里；先决定角色及源码保存方式，再考虑后端接入。 |

编辑器预览、已发布页面、Cloudflare Worker是不同入口。两个Lovable已发布版本的完整commit/API及发布时间仍待核实，不能从最新编辑源码推定发布状态。详见第5章。

<a id="nav-local"></a>
### 导航六：本地构建与归档——找正确版本、发布证据和恢复材料

| 名称与入口 | 用途及关联 | 当前状态 | 今后去哪里 |
|---|---|---|---|
| [主钱包工作区](/Users/ck/Downloads/fastlink-prime-wallet-dev-release) | Prime本地7581a75；未推到同名远端的两提交、未提交文档与stash仍原位保留。 | 历史/开发材料；不是当前DEV前端完整身份。 | 普通开发与原改动查这里；准确线上源码先按下面004定位。 |
| [后端工作区](/Users/ck/Downloads/fastlik-backend) | 后端9777084、两份未提交测试；有Dockerfile、锁文件、构建/晋级脚本。 | 历史/开发材料；不能替代DEV023额外源码。 | 查既有后端Git历史/工作区测试；构建文件逐项状态看6.1。 |
| [023后端源码](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-023/candidate/backend) · [源码校验清单](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-023/SOURCE-SHA256SUMS.txt) | 当前DEV镜像对应806文件；b337bc9+15修改/44新增；配套263前端不是当前DEV前端。 | 已核实在用（DEV来源证据），已保全。 | DEV后端开发/恢复起点；同时保留基准、增量和原清单，不能虚构单一Git提交。 |
| [002后端基准](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-002/base) | 023所依据b337bc9基准，762文件。 | 历史材料，已保全。 | 对比023额外改动、验证恢复时使用。 |
| [004当前DEV前端源码](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/B03-CREGIS-CLOSEOUT-004/workspace) · [004构建包和身份](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/B03-CREGIS-CLOSEOUT-004/artifacts) | 独立Git/ec29d29，260源码；原包48文件；对应CF-A 57a0a62b发布链。 | 已核实在用（DEV来源证据），源码/包已保全；完整历史未保全。 | 当前DEV前端修改/恢复先到这里；保留bun.lock、配置、原始包及版本对应。 |
| [006实际前端发布材料](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/B03-CREGIS-CLOSEOUT-006) | 使用004原包发布；保存48项输入与Cloudflare版本回读证据。 | 历史材料，已保全。 | 查“究竟发布了哪个包”看此目录；只读记录，不直接运行历史部署指令。 |
| [023构建证据](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-023) · [024 GHCR上传记录](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-024) · [028配置记录](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-028) · [029部署记录](/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-029) | 源码→镜像→配置→Railway DEV部署证据链；025–027是中间方案/排障记录。 | 历史材料，选入范围已保全。 | 发布溯源和配置覆盖排障查6.1、6.5；NOT-APPLIED表示提案，不能当生效配置。 |
| [GHCR镜像入口](https://github.com/xw564477242-cmyk/fastlik-backend/pkgs/container/fastlik-backend) | private包fastlik-backend；DEV固定50ab96…；另有历史恢复镜像。 | 已核实在用（DEV镜像来源）；其他版本为历史材料。 | 查镜像身份用完整digest，不靠可变tag；恢复优先已有Release校验包。 |
| [GHCR旧候选包](https://github.com/xw564477242-cmyk/fastlik-backend/pkgs/container/fastlik-backend-dev-candidate) | fastlik-backend-dev-candidate /6460e22…；当前已识别服务未引用。 | 历史材料；是否有其他用途待核实。 | 保留候选/工作流证据，不凭未被当前服务引用就删除。 |
| [私有恢复归档](https://github.com/xw564477242-cmyk/fastlink-recovery-archive) · [制品下载](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/releases/tag/inventory-dev-2026-09-26) | 3127项材料条目（含不同版本）；前端原包、后端bundle、DEV镜像均已回下载校验。 | 已核实在用（恢复来源）；不是整个系统备份完成。 | 失去本机先看6.8覆盖表和归档README/清单，下载后核验SHA；不直接启动应用或导入镜像。 |
| [两份暂停bundle与本地校验材料](/private/tmp/fastlink-recovery-20260926) | 完整钱包/前端历史含anon JWT而暂停；本地/tmp含原包、断点与校验副本。 | 历史材料；两份完整bundle未异机保全。 | 完整历史需另定安全保存方案；同盘/tmp不是独立备份，也不是长期可靠保管位置，不清理原材料。 |

恢复边界：已保存源码/文件和安全补丁，不等于所有Git祖先/检查点、秘密、业务数据、离线依赖或完整运行系统均可恢复。唯一总表仍是本文件；本次阅读导航尚未推送到归档，既有GitHub备份截至上一轮，不新增远端写入。

<a id="nav-decisions"></a>
### 需要你决定的问题（建议不等于执行授权）

| 需要你决定 | 建议 | 依据与仍未知部分 |
|---|---|---|
| 对外/团队正式入口是哪一个：Prime、旧Wallet、Lovable Wallet？ | 先指定各自服务的人群和用途；Prime可作为当前DEV工作的优先入口，其余保留，确认使用方后再安排入口归并。 | 三者有不同源码/发布链；当前只有DEV来源链闭合，真实用户使用未核实，不能按版本旧认定应删除。 |
| 正式运营后台以fastlik-Admin还是SaaS Hub继续建设？ | 先把Admin列为已有后台实现，把Hub列为设计参考；你决定是否沿用、合并设计或独立开发。 | Hub尚未连接GitHub、登录为预览，不能认定已替代Admin；Admin的实际运营用户同样待确认。 |
| Website、GitHub Pages、PR预览、CF-B旧Prime各保留什么角色？ | 先标注官网/演示/验收/兼容入口及负责人；未知资源暂留，形成使用证据后再决策。 | 资源和发布记录存在，但当前用途不清；没有删除依据。 |
| TEST额外Postgres、空Railway项目/环境是否另有计划？ | 保持原样，先由你确认历史目的或使用方。 | TEST后台当前连接Supabase；额外Postgres并非已证明无数据/无用途。空项目也可能是预留。 |
| 哪个Supabase账号负责DEV/TEST、生产及Lovable数据库？ | 提供对应项目现有管理访问条件或确认负责人；优先看备份与恢复能力，再决定是否增强隔离。 | 目前管理清单不完整；DEV/TEST只有直接表级授权隔离证据，组织、备份/PITR及完整边界仍未知。无需在聊天贴密钥。 |
| 两份完整历史、秘密、数据库、第二处独立备份如何补齐？ | 后续单独确定安全历史归档、秘密保险库和数据库备份方案，再选不同账号/介质的第二处备份。当前已验证GitHub归档继续保留。 | 当前文件恢复覆盖已补齐，但完整历史暂停、业务库/秘密未备份；GitHub归档与原库存在同账号风险。此轮不实施。 |
| 后续开发的正式源码基线及文档主入口如何确立？ | 先用已保全DEV身份作为比对基准，保留“基准+额外改动”描述；历史对话梳理完成后再决定如何收敛到开发分支，以及Control Plane与本总表的分工。 | 当前DEV不等于远端dev/main；主工作区与嵌套源码不同，贸然选分支会遗漏改动。归档库只做恢复，不自动转成开发库。 |

**下一轮待办，未在本轮完成**：按2026年7月→今日的时间线批量遍历可访问历史对话，以正文实质识别成果，区分计划、执行报告、证据和被替代结论，形成结构化基线写入本总表。此轮曾开始读取历史入口，已按你的补充要求停止；不把局部读取列为“全部遍历完成”，不在本轮生成历史基线。

---

以下保留原有总览、六章完整技术明细及证据，内容和历史核查时间不变。

唯一持续维护文件：`/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/FASTLINK-INVENTORY/FastLink-项目现状总表.md`。

**当前目标：完整整理 FastLink 资产，并按用户批准执行第6.3节私有保全。第一版功能范围讨论仍暂停。** 前期只读盘点事实保留；本轮仅新建专用私有归档仓库、在临时目录收集材料、向新仓库提交/推送/上传Release、回下载校验及更新本总表。未修改原六仓库、原始源码/配置、线上业务资源；未构建、运行应用、部署、迁移或恢复stash。

**证据规则与时间**：已核实只代表所列元数据/文件事实，不代表业务验收。历史记录与本次平台事实分别标注；未知项明确待核实。首轮平台快照2026-09-26 18:10–18:18，源码校验18:25–18:32，第二账号/关联初查18:39–18:47；本轮补查截至同日20:06（北京时间UTC+8）。新表标“本轮”均指这一批只读补查；GitHub提交/工作流原始时间注明UTC，Cloudflare浏览器时间按本机UTC+8展示。没有宣称所有资产都在同一分钟刷新。

**最新保全结论（2026-09-27 00:22 北京时间）**：本轮收尾检查完成。镜像已全量回下载，SHA及全部层可读性通过；原2357项材料之外补存770项安全源码/基准/stash文件并回下载校验，共3127项清单条目。两份前端/钱包完整历史bundle仍暂停上传，不能宣称全部历史或整个系统已保全。密钥、业务数据库、第二独立备份未处理。最新恢复覆盖见6.8；6.7保留上轮历史结果，第1–5章平台状态沿用各自核查时间。

| 资产 | 做什么 / 如何连接 | 当前状态 | 待确认 | 下一步处理 |
|---|---|---|---|---|
| GitHub 6仓库（齐全，缺0） | Prime、旧Wallet、Admin、Website → 后端；Control Plane为文档与自动化控制库 | 6个均未归档；开发/发布分支和实际部署版本分开记录 | 4个仓库的正式本地目录、实际业务使用 | 保留所有仓库，按第1章补定位，不将默认分支当线上版本 |
| Supabase | Railway DEV/TEST共用aegn…；生产xlf…；Lovable另有数据库连接 | 3个明确project ref，另1个未识别ref的Lovable连接；管理平台清单不完整；4个数据库目标可读元数据 | 组织归属、备份/PITR、Auth实际使用及隔离完整性 | 补管理权限；已有直接表级隔离证据，不盲目迁移 |
| Cloudflare 2账号 | 第一账号3个Prime Worker；第二账号14个Worker → 对应Railway后台 | 共17 Worker已列出，主要9个旧前端发布来源已闭合；未发现独立Pages项目 | 真实业务使用、逐Worker自定义路由完整性、5个特殊Worker完整源码发布链 | 保留资源；先确认使用方，不因名称或低请求量判定可删 |
| Railway 3项目 | 4个后端环境、2个Postgres服务；另有空项目/环境 | 后端部署成功；既有health检查200；数据库服务SUCCESS | TEST额外Postgres用途、UAT前端、部分配置标识差异、业务验收 | 保留，状态分层记录，不用部署试错 |
| Lovable 2项目 | Wallet主分支编辑/发布入口；SaaS Hub为Admin界面预览 | 两个已发布域名；Wallet Git同步，Hub未连Git；均有Supabase连接 | 已发布快照、运行时API、Hub业务定位及数据库归属 | 建议保留Wallet编辑关联；Hub先保留设计资产，由用户决定后续角色 |
| 本地源码/构建/GHCR/部署证据 | 023→024→028→029后端链；004→006前端链 | 当前源码快照、前端包与后端bundle已回下载验证；DEV镜像已上传待校验；不改变原版本身份 | 两份历史bundle、密钥与数据库独立恢复条件 | 按6.7处理缺口，不将材料可读取等同业务恢复 |
| 新增私有恢复归档库（不计入原六库） | fastlink-recovery-archive保存审查通过的源码/证据；私有Release保存三个制品及校验清单 | 归属xw564477242-cmyk、private已核实；无根部署workflow | 第二独立介质、账号共因故障防护 | 保留现有备份，后续另行安排离线副本 |

## 1. GitHub 六个仓库与本地资产

来源：本轮GitHub REST仓库、关键分支commit、Actions、Git Trees、Pages元数据；本地Git与Codex已保存项目配置。以下6个地址均已确认，默认分支均为main，archived=false。公开/私有只是现有状态，本轮不更改。

| 准确地址 / 可见性 | 用途与使用状态 | 开发分支 / 实际部署来源 | 最新提交时间（明确范围，UTC） | 本地与关联平台 |
|---|---|---|---|---|
| https://github.com/xw564477242-cmyk/fastlink-prime-wallet / 公开 | 新钱包；当前DEV部署链仍引用其本地派生源码；Lovable仍同步 | 远端dev=`49d29d8…`，test=`7433607…`，main=`e8ccb6a…`；当前DEV来自独立本地`codex/b03-cregis-closeout-004-frontend-closure`/ec29d29，不是远端dev；TEST从test、生产历史从main发布 | main 2026-09-17 12:08:13；dev 09-15 21:42:47；test 07-28 08:58:00 | 当前工作区及004嵌套仓库；Cloudflare第一账号、Lovable Wallet；调用Railway |
| https://github.com/xw564477242-cmyk/fastlik-backend / 私有 | 共享业务API；当前4环境仍引用该仓库源码或其派生镜像 | dev=`b337bc9…`；main=`74e5be0…`；test=`1efc76e…`存在但线上TEST实际为feature/sanlx-readonly-fixture/`1cb52b3…`；UAT=dev，生产=main，DEV=023镜像（基准+额外改动，无单一提交） | main 2026-09-06 13:37:05；dev 09-13 17:57:24；test 07-28 15:27:14 | `/Users/ck/Downloads/fastlik-backend`及023副本；Railway、GHCR、Supabase/PG |
| https://github.com/xw564477242-cmyk/fastlik-app / 公开 | 旧C端钱包：wallet/cards/dashboard；历史版本仍部署，是否仍供真实业务使用待确认 | dev=`91ce890…`、test=`89a5eed…`对应第二账号；Cloudflare生产main历史`109e481…`；当前main=`fb05291…`，另有GitHub Pages | main 2026-09-05 03:27:26；dev 08-26 04:15:28；test 07-28 08:58:00 | 正式本地目录/改动未知；第二账号旧Wallet及PR Worker、GitHub Pages |
| https://github.com/xw564477242-cmyk/fastlik-Admin / 公开 | 运营后台：多租户、用户/KYC、卡、交易、清算等；历史版本仍部署，业务使用待确认 | dev=`9c2ae00…`、test=`4fd40f2…`、main=`7228905…`与Cloudflare部署日志对应；另有codex/lovable-admin-openapi-binding开发记录 | main 2026-07-28 14:16:02；dev 08-09 16:50:30；test 07-28 08:57:59；该codex分支最近push 08-11 05:09:42（push时间不是commit时间） | 正式本地目录/改动未知；第二账号Admin、GitHub Pages；Railway API |
| https://github.com/xw564477242-cmyk/fastlik-Website / 私有 | Website站点及同源API代理；历史版本仍部署，正式业务角色待确认 | dev=`798a9f8…`、test=`90a7345…`、main=`7b54407…`均已有对应发布日志 | main 2026-07-28 14:22:02；dev 08-02 19:42:46；test 07-28 11:12:57 | 正式本地目录/改动未知；第二账号Website；Railway API |
| https://github.com/xw564477242-cmyk/fastlink-control-plane / 私有 | README明示为项目事实、PRD、任务、决策、证据与运维控制库，**不保存/替代业务源码**；自动化历史保留，当前使用频率待确认 | main=`3396b1e…`，dev=`ccaeaec…`；未发现作为前后端服务的部署分支；最近Specialist Agents工作流failure（2026-08-26 07:53:27 UTC） | main 2026-08-02 02:23:47；dev 08-20 05:29:08 | 正式本地目录/改动未知；GitHub文档/Actions，未证明关联Railway服务 |

上表列出主要分支尖端时间。本轮另以GitHub GraphQL完整分页读取六库当前refs/heads（80/314/76/58/64/66条），以下补齐所有当前分支尖端中的最新committer时间；不含已删除分支、未推送本地提交或reflog。

| 仓库 | 当前远端分支尖端最新提交（UTC） | 分支 / SHA |
|---|---|---|
| fastlink-prime-wallet | 2026-09-17 12:08:13 | main / e8ccb6a508f478d7a948f4ccebaa3d73dcbbfe18 |
| fastlik-backend | 2026-09-13 17:57:24 | dev / b337bc96dfd587326a3c43d890d22ca251ca932d |
| fastlik-app | 2026-09-06 07:02:48 | docs/pr69-uat-audit-20260906 / 72db1fa585cdb71024eda6b6a6a8f2d4d0f1113d |
| fastlink-control-plane | 2026-08-20 05:29:08 | dev / ccaeaeca55fba2b0c50bdfb971d60af00e4bb16c |
| fastlik-Admin | 2026-08-11 05:07:32 | codex/lovable-admin-openapi-binding / 24e7e3bcfef6e3b95abd29f6028e1bbb71e9c4ac |
| fastlik-Website | 2026-08-02 19:42:46 | dev / 798a9f8f51dce62c7136962f99c04e51b650cf2c |

最近push分别为Prime 09-17 12:08:14、Backend 09-13 17:57:25、旧Wallet 09-06 07:03:11、Admin 08-11 05:09:42、Website 08-02 19:42:46、Control Plane 08-20 05:29:08（均UTC）。

本轮补查Codex保存的本地项目仅当前钱包目录与`/Users/ck/Documents/ChatGPT/SaaS金融平台`；后者为空Git仓库，不能当Lovable SaaS Hub正式源码。Downloads/Documents/Desktop下最多5层查找Git根目录（跳过outputs、依赖缓存等）只定位到上述两个实际源码仓库；另4库本地状态为**未定位/未知，不是干净或已推送**。没有重新逐个审计17份副本。

补充发布入口：GitHub Pages元数据确认旧Wallet为 https://xw564477242-cmyk.github.io/fastlik-app/ ，Admin为 https://xw564477242-cmyk.github.io/fastlik-Admin/ ，均built、main:/docs、无自定义CNAME。Website与Prime的Pages入口本轮不可读/不存在，不能以404区分所有原因。旧Wallet当前main的Cloudflare生产工作流[33941902143](https://github.com/xw564477242-cmyk/fastlik-app/actions/runs/33941902143)状态waiting；同SHA Pages工作流33941901694成功。**Pages built不是Cloudflare已更新的证据**。

### 已核实的本地工作区与未提交材料

| 组件 | 仓库 / 本地目录 | 本地分支 / HEAD | 未提交及推送状态 | 状态、来源、时间 |
|---|---|---|---|---|
| Prime Wallet | https://github.com/xw564477242-cmyk/fastlink-prime-wallet；`/Users/ck/Downloads/fastlink-prime-wallet-dev-release` | `codex/dev-version-006-snapshot` / `7581a751d5964d481d335131c856270ccc98238b` | 同名远端领先2提交；history-journal 增20行；根目录5份对话记录、docs下6份文档及 outputs 未跟踪；暂存区空；1份stash | 已核实；git status/log/stash、实时 ls-remote；2026-09-26 |
| Backend | https://github.com/xw564477242-cmyk/fastlik-backend；`/Users/ck/Downloads/fastlik-backend` | `codex/fix-callback-event-prisma-mapping` / `9777084124316c4b13b5dc8cbb34ebbe6bf7ea5e` | 2个测试文件新增56行；暂存区空、无未跟踪文件、无stash。无同名远端/上游，但本地各分支提交均已被可核实的实时远端分支历史覆盖 | 已核实；git及实时远端分支祖先对比；2026-09-26 |
| 其他本地项目 | `/Users/ck/Documents/ChatGPT/SaaS金融平台` | main，无提交 | 空Git仓库，无远端/源码 | 已核实；本地目录及Git；2026-09-26 |

后端未提交文件：`src/third-party/providers/cregis.provider.spec.ts`（非法回调nonce测试，+8行）、`src/third-party/third-party-asset.service.spec.ts`（配置缺失与P2022测试，+48行）。钱包未推到同名分支的提交：`f9d14f1`（基线权责附录）、`7581a75`（Cloudflare部署Bun版本）。不能把“同名分支未推送”等同于“相同改动从未进入其他分支”。

outputs 首轮统计为58,080个未跟踪文件（不含本次新文档）；其中17份含Prisma schema的后端副本没有独立.git，不认定任何一份为正式版本。18个后端临时工作树登记路径已不存在，不清理。


#### 主钱包目录未提交材料明细（2026-09-26 Git盘点）

已修改：`docs/history-journal.md`（+20行，历史Cregis记录）。未跟踪根目录文档：
- `CONVERSATION-2026-09-10-BEFORE-23-00.md`
- `CONVERSATION-2026-09-11-BEFORE-23-00.md`
- `CREGIS-2026-09-10-AM-CONVERSATION-RECOVERY.md`
- `CREGIS-2026-09-10-PM-TO-CLOSE-CONVERSATION-RECOVERY.md`
- `PROJECT-POST-CREGIS-CONVERSATION-RECOVERY.md`

未跟踪docs文档：
- `CANONICAL-CARD-PROVIDER-PORT-DESIGN-2026-09-11.md`
- `CARD-PROVIDER-IMPLEMENTATION-PRECONDITION-EVIDENCE-2026-09-11.md`
- `CARDS-PROVIDER-CHAINS-INVENTORY-2026-09-11.md`
- `THIRD-PARTY-API-PLUGGABILITY-AND-TENANT-UNIFIED-API-GAP-REPORT-2026-09-11.md`
- `THREDD-SANDBOX-UAT-PREPARATION-PACK-2026-09-11.md`
- `THREDD-SANDBOX-UAT-READINESS-GAP-REPORT-2026-09-11.md`

`stash@{0}`：`On (no branch): codex-dev-infra-docs`，主改动包含DEV-BASELINE.md增加499行；本轮只读补查含未跟踪文件的stat：DEV-BASELINE.md +499行、history-journal.md +41行，共两文件+540行；没有恢复stash，内容敏感性与整合方式仍待审计。本表位于未跟踪outputs中，也是新增未提交文档。主目录src未发现未提交变更；嵌套副本的源码差异不能由主目录git status概括。


## 2. Supabase 项目、用途、schema及隔离

来源：前轮Railway配置；本轮Supabase组织API、Lovable数据库状态/源码配置、只读数据库系统目录。没有查询业务表行、Auth用户记录或Storage对象；Lovable只查询了Storage bucket配置数量。直接数据库连接通过已有服务凭据在子进程内存中使用，设置只读事务默认及超时，未输出密码/连接串。

**盘点范围不完整**：当前Supabase管理连接器可见组织仅`Xw1134315560-wq's Org`（`wljznzorwjbfmonrzrrc`），项目列表为空；不能据此说FastLink没有数据库，也不能把下面项目强行归属该组织。已识别**3个明确project ref**，另有**1个ref尚未识别的Lovable Wallet数据库连接**。四个连接目标的public schema目录不同，但不把这种差异作为完整组织/项目总数的证明。

| 项目/连接 | 账号/组织 | 已知环境与连接方 | schema / Auth / Storage可见事实 | 运行与备份状态 |
|---|---|---|---|---|
| `aegnraizywooctqxskme` | 管理归属待核实；不可自动归属当前可见组织 | Railway DEV、TEST；由各Prime/旧Wallet/Admin/Website前端经后台间接使用 | public 66表/66启用RLS；fastlink_test 50表/2启用RLS；auth 27表、storage 8表。DEV/TEST应用角色均无auth/storage USAGE/表SELECT；Auth实际登录使用、Storage bucket配置未核实 | 本轮元数据连接成功；项目管理健康、自动备份/PITR、最近备份/恢复演练待核实 |
| `xlfiafomdhmrlzvxbprk` | 账号/组织待核实 | Railway PRODUCTION；生产前端经后台间接使用 | public 44表、0表启用RLS；auth 27表、storage 8表。是否暴露Data API、角色权限、Auth/Storage实际使用待核实；不能只凭RLS=0断言匿名可访问 | 本轮元数据连接成功；管理健康/备份/PITR/恢复结果待核实 |
| `uhfncxzadawdtlhmurnw` | Supabase账号/组织待核实；Lovable归属工作区ivSy5jpbOyVMsSRvbVbG | Lovable SaaS Hub；不能归为Railway DEV/TEST/生产 | `supabase/config.toml`明确ref；public四表clicks、links、pages、profiles，四表均RLS on/force off；有auth/storage schema；Storage配置0 bucket。代码含Supabase客户端，但当前Admin登录为预览占位 | Lovable数据库查询可读；使用频率、登录提供方配置、备份/PITR未知 |
| Lovable Wallet数据库连接（ref待核实） | Lovable同工作区；Supabase账号/组织未知 | 与Wallet项目关联的数据库，当前Git源码未见Supabase配置/客户端 | public两表mock_cards、mock_card_txns，均RLS on/force off；有auth/storage schema；Storage配置0 bucket。表名只表明历史/模拟用途线索，未读取记录，不能证明仍被已发布页面使用 | 数据库元数据可读；project ref、备份/PITR及实际使用未知。current_setting api_external_url为空，未继续探查密钥 |

Supabase表目录和RLS标志是实际元数据；Auth/Storage系统表存在不等于业务启用，bucket=0不等于已审计所有外部存储。Lovable Wallet当前108个项目文件中未见Supabase客户端或config.toml，而backend-api.ts面向FASTLINK API；数据库更像保留资源，**用途待用户/发布证据确认**。

### DEV/TEST隔离：已从名称核对推进到直接权限证据

| 检查项 | DEV连接角色 | TEST连接角色 | 结论/限制 |
|---|---|---|---|
| 连接配置 | SANDBOX，同项目，未显式schema；源码缺省public | TEST，LOGICAL_SCHEMA，schema=fastlink_test | 同项目内逻辑隔离；不是物理独立项目 |
| 角色 | 非superuser、无BYPASSRLS、无表所有权 | 同左 | 已核实当前服务DATABASE_URL对应角色，不代表所有管理员/迁移角色 |
| public直接表权限 | USAGE=true，SELECT 66/66；具INSERT/UPDATE/DELETE中至少一种的表64/66 | USAGE=true，SELECT 0/66，写权限0/66 | TEST角色无直接读取/写入DEV public表的授权；统计未执行写操作 |
| fastlink_test直接表权限 | USAGE=false，SELECT 0/50，写权限0/50 | USAGE=true，SELECT 50/50，具至少一种写权限48/50 | DEV角色无直接读取/写入TEST表的授权 |
| schema CREATE | 两个业务schema均false | 同左 | 两角色均非建表角色 |
| 可执行SECURITY DEFINER函数 | public中1个 | public中1个 | 未执行函数；函数路径、角色切换、视图/策略语义和API租户边界仍待审计，不能声称完整隔离测试通过 |
| DIRECT_URL一致性 | 变量可见，项目一致 | 当前Railway变量清单未返回DIRECT_URL，部署源码却要求其存在并匹配schema | 运行时有效配置来源仍需解释，不能仅据缺字段断言服务故障 |

证据：`pg_catalog.pg_namespace/pg_class/pg_roles/pg_proc`、`has_schema_privilege/has_table_privilege/has_function_privilege`只读元数据；TEST实际部署commit `1cb52b3cc9410bf6b8dbddebe65ad5ac9a2eef56`的env.validation.ts与app.module.ts，DEV已定位023源码。**直接表级授权隔离已核实，完整隔离有效性尚未验收**。

管理缺口入口：[DEV/TEST](https://supabase.com/dashboard/project/aegnraizywooctqxskme/settings/general)、[生产](https://supabase.com/dashboard/project/xlfiafomdhmrlzvxbprk/settings/general)、[Hub](https://supabase.com/dashboard/project/uhfncxzadawdtlhmurnw/settings/general)。需要具有这些项目元数据/备份查看权限的现有账号；Wallet数据库还缺ref。无需在聊天提供密钥。

## 3. Cloudflare 两个账号与发布资源

本轮补齐应用总数、数据库资源、精确发布时间及主要旧前端的GitHub日志对应；18:39–18:47已核实的API指向复用。账号别名用于本表识别，不是新建环境。

| 本表别名 | 平台账号 / ID | 负责业务 | 当前资源与使用状态 |
|---|---|---|---|
| CF-A：Prime账号 | Xw1134315560@gmail.com's Account / `2e8bea79bb07cc0cd8f6edb028618dd7` | 新Prime Wallet的DEV/TEST/生产 | Workers和Pages完整列表为3 Worker；当前DEV使用57a0a62b构建链。真实业务流量/用户使用未核实 |
| CF-B：旧站点账号 | Adhesive Snowshoe / `af8ac20dee08abe5ec98a892ae83873e` | Admin、旧Wallet、Website及预览/旧Prime资源 | 14 Worker均仍有发布记录；历史版本仍部署，是否继续承载业务逐项待确认。CLI对此账号10000无权，浏览器可读 |

第一账号域名统一为`https://<Worker>.xw1134315560.workers.dev`；第二账号为`https://<Worker>.adhesive-snowshoe.workers.dev`。以下均是实际平台资源，不从文件名推断环境。本轮20:05–20:06两个账号的domains/overview均显示“没有数据”，没有发现托管域名；尚未逐Worker读取全部自定义路由，不能把账号域名清单为空扩张为所有外部域名/路由不存在。

### CF-A：3个Prime Worker

| Worker / 环境 | API指向 | 当前100%版本 / 最近发布时间（UTC） | 发布来源 |
|---|---|---|---|
| fastlink-prime-wallet-dev / SANDBOX | DEV Railway | `57a0a62b-05c5-46a9-9bf3-494397f04cb9` / 2026-09-22 07:54:20.950 | Wrangler；004本地ec29d29源码和原构建包→006部署记录；详见第6章 |
| fastlink-prime-wallet-test / TEST | TEST Railway | `d4b833a9-7fa9-4ebf-b123-77005bc0b416` / 2026-07-28 11:29:02.683 | GitHub Actions30354930208；test / `7433607…` |
| fastlink-prime-wallet / PRODUCTION | 生产Railway | `823a3e1e-29e5-4ecf-b13f-286c90d0bc18` / 2026-07-28 14:20:48.365 | GitHub Actions30367852749；main历史`561df36…`；最新main工作流skipped，未代替当前版本 |

来源：本轮wrangler deployments list结果按created_on取最新（不是数组第一项），结合前轮versions view绑定和Actions日志；第一账号UI列表Showing 1–3 of 3。前轮命令行访问三个前端health/readyz均403，业务可用性未验收。

### CF-B：14个Worker的环境/API/源码声明映射

下表后台/数据库映射对应第4章。仅标为“声明SHA存在”的预览资源，不能等同完整发布源码认证。

| 实际环境 | 应用名 | 配置指向的后台 / 数据库项目 | 平台声明FASTLINK_BUILD_SHA / GitHub仓库 | 状态及来源 |
|---|---|---|---|---|
| DEV / SANDBOX | fastlink-admin-dev | DEV后台 / aegnraizywooctqxskme | `9c2ae0034e5104e331f01dd2146d00e164b1d844` / fastlik-Admin | 平台设置已核实；GitHub该commit存在 |
| DEV / SANDBOX | fastlink-wallet-dev | DEV后台 / aegnraizywooctqxskme | `91ce890fcb27ed042d9547d3083c63bd2e2e31d6` / fastlik-app | 同上 |
| DEV / SANDBOX | fastlink-website-dev | DEV后台 / aegnraizywooctqxskme | `798a9f8f51dce62c7136962f99c04e51b650cf2c` / fastlik-Website | 同上 |
| TEST | fastlink-admin-test | TEST后台 / aegnraizywooctqxskme，配置schema fastlink_test | `4fd40f20f2ca27e9bb1ad9e7dd9c531964235732` / fastlik-Admin | 同上 |
| TEST | fastlink-wallet-test | TEST后台 / 同上 | `89a5eed87395670f99a94e4075f25a5846d7892a` / fastlik-app | 同上 |
| TEST | fastlink-website-test | TEST后台 / 同上 | 设置未显示BUILD_SHA；发布日志对应`90a7345e8b9e281b0acffc34f6c0971e30513ab5` / fastlik-Website | 已核实；当前c3a50afe与Run 30354646937日志一致 |
| PRODUCTION | fastlink-admin | 生产后台 / xlfiafomdhmrlzvxbprk | `7228905b4319187db40754832d30c6d9bbe2ff8f` / fastlik-Admin | 平台设置已核实；GitHub该commit存在 |
| PRODUCTION | fastlink-wallet | 生产后台 / xlfiafomdhmrlzvxbprk | `109e481767c179f3ab84439b583bc4bb9f41c460` / fastlik-app | 同上 |
| PRODUCTION | fastlink-website | 生产后台 / xlfiafomdhmrlzvxbprk | `7b5440772069cecc03a1682bc5d2140317c54edb` / fastlik-Website | 同上 |
| DEV指向，应用自身环境声明待核实 | fastlink-prime-wallet-dev | BACKEND_ORIGIN指向DEV后台 / 后台配置为aegnraizywooctqxskme | 设置只见BACKEND_ORIGIN，无BUILD_SHA/ENVIRONMENT | 与第一账号当前57a0a62b版本是不同资源；不能合并版本身份 |
| TEST，预览命名资源 | fastlink-wallet-pr-70-preview-test | TEST后台 / aegnraizywooctqxskme，配置schema fastlink_test | `adca36099644868b05ad806c06c4ca1dabdccf75` / fastlik-app；声明SHA存在，发布链/分支待核实 | 当前配置已核实；不因PR名字断言临时资源已停用 |
| DEV / SANDBOX，PR命名资源 | fastlink-wallet-pr-70-dev | DEV后台；UPSTREAM_ORIGIN另指向fastlink-wallet-dev / aegnraizywooctqxskme | `2480fe3967438d3b1c6375b713a39d32dc18a734` / fastlik-app；声明SHA存在，发布链/分支待核实 | 当前配置已核实；未执行请求验证代理实际链路 |
| DEV / SANDBOX，PR命名资源 | fastlink-wallet-pr-69-dev | DEV后台；UPSTREAM_ORIGIN另指向fastlink-wallet-dev / aegnraizywooctqxskme | `1f2d794d367dea471e7db128d87be3179de1365e` / fastlik-app；声明SHA存在，发布链/分支待核实 | 同上 |
| DEV / SANDBOX，PR命名资源 | fastlink-wallet-pr-48 | DEV后台；BACKEND_REQUEST_ORIGIN为fastlink-wallet-dev / aegnraizywooctqxskme | `91e64b79193d2145259c1df763ff5419aae54855` / fastlik-app；声明SHA存在，发布链/分支待核实 | 配置已核实；REQUEST_ORIGIN不能直接等同代理上游 |


### CF-B：精确发布记录与来源补证

本轮浏览器部署历史页`https://dash.cloudflare.com/af8ac20dee08abe5ec98a892ae83873e/workers/services/<Worker>/production/deployment-history`读取最新记录，均Wrangler、100%。时间为浏览器显示的北京时间；版本短号来自当前平台，完整UUID以匹配的历史GitHub部署日志补齐。部署历史证明资源曾发布并仍列为可用，不证明有真实用户正在使用。

| Worker | 最近发布时间（UTC+8） | 当前版本 | 对应历史GitHub Actions / 源分支 |
|---|---|---|---|
| fastlink-admin-dev | 2026-08-10 00:50:59 | d28d7fad-2193-4bf2-be2e-46cecb7fe14c | fastlik-Admin / 31324837910 / dev |
| fastlink-wallet-dev | 2026-08-26 12:16:06 | c4fb44b2-f7aa-4f43-b4a7-4dc1afa22216 | fastlik-app / 32929537141 / dev |
| fastlink-website-dev | 2026-08-04 19:04:31 | d0a27be0-39eb-4497-a515-8a84a8311fb6 | fastlik-Website / 30903250521 / dev |
| fastlink-admin-test | 2026-07-28 17:59:20 | 25a36a07-941f-4de4-822b-a489b438f477 | fastlik-Admin / 30348863749 / test |
| fastlink-wallet-test | 2026-07-28 17:59:18 | 5f627c88-c5aa-4268-a536-06a359157e92 | fastlik-app / 30348865711 / test |
| fastlink-website-test | 2026-07-28 19:24:57 | c3a50afe-b57b-4237-a0a5-b365d5a7325f | fastlik-Website / 30354646937 / test；补齐此前未知的90a7345源码 |
| fastlink-admin | 2026-07-28 22:16:40 | 02192f97-e6f7-4943-9b0d-bf57bc99ee95 | fastlik-Admin / 30367516555 / main |
| fastlink-wallet | 2026-07-28 22:18:40 | cafc5552-f8f1-45a9-8956-9f56b6f47941 | fastlik-app / 30367672945 / main历史版本 |
| fastlink-website | 2026-07-28 22:22:34 | 985f73dc-a8b7-4032-9cf0-29a7a929987a | fastlik-Website / 30368001975 / main |
| fastlink-prime-wallet-dev | 2026-07-25 21:09:07 | 36660275（仅短号） | 旧资源；完整源码/分支未知，不是CF-A的57a0a62b |
| fastlink-wallet-pr-70-preview-test | 2026-08-29 17:11:56 | ef5eb9ea（短号） | 平台备注PR70 readonly TEST profile adca36099644；SHA在fastlik-app存在，源分支/完整构建链未知 |
| fastlink-wallet-pr-70-dev | 2026-08-29 15:33:14 | 49072860（短号） | 平台Wrangler；SHA在fastlik-app存在，源分支/完整构建链未知 |
| fastlink-wallet-pr-69-dev | 2026-08-25 22:17:18 | ae45ee9a（短号） | 同上 |
| fastlink-wallet-pr-48 | 2026-08-01 22:45:12 | a8f8618d（短号） | 同上 |

Actions证据地址按`https://github.com/xw564477242-cmyk/<仓库>/actions/runs/<编号>`准确定位；本轮读取各运行日志的Current Version ID，与平台短号一致，并读取该run的head_sha/head_branch。前9项已把“平台版本→发布日志→仓库/分支/commit”关联起来，尚未逐字节复核远端静态资源或重建包。既有“只有BUILD_SHA声明”的限制据此更新，但不升级为可重复构建认证。

### 两账号数据库与存储范围

CF-A本轮：D1列表`[]`、KV namespace列表`[]`；Hyperdrive list未列配置；R2返回需启用（10042），未开通；Pages UI与CLI未列项目。CF-A Durable Objects页面明确尚未创建，Queues清单为空（本轮20:03–20:05补查）；没有创建这些资源。

### 第二账号数据库与其他资源

只看产品清单和绑定元数据，未打开表、KV条目、对象内容或业务日志。

| 资源类型 | 平台当前结果 | 状态、来源、核查时间 |
|---|---|---|
| D1 SQLite | 显示“您没有D1数据库” | 已核实；账号/workers/d1；18:40–18:41 |
| Hyperdrive（Postgres/MySQL连接） | 显示“您没有配置” | 已核实；/workers/hyperdrive；18:41 |
| Workers KV | 命名空间列表为空，显示创建入口 | 已核实；/workers/kv/namespaces；18:41 |
| R2 | 跳到开通订阅页，没有取得bucket清单 | 已核实页面状态；/r2/plans；18:41；未开通、不把此页视为全账户历史存储审计 |
| Durable Objects | 显示尚未创建任何对象 | 已核实；/workers/durable-objects；18:46 |
| Queues | 清单为空，显示创建队列入口 | 已核实；/workers/queues；18:46–18:47 |
| 应用绑定 | 14个已查看设置均无连接的数据绑定；Admin DEV概览另有静态ASSETS | 已核实当前UI所示；18:42–18:46；不排除代码经HTTP访问外部服务 |

因此未发现第二账号内承载FastLink业务数据库的D1/Hyperdrive/KV/DO资源；实际外部数据库用途由Railway配置指向Supabase。此结论不等于已审计Cloudflare全部产品或全部外部HTTP依赖。


以上“空清单”仅针对指定账号和指定产品的本次可见范围。没有打开存储对象或业务日志，也没有因历史/低流量而删除或停用任何资源。

## 4. Railway 项目、环境、服务与运行状态

本轮list_projects确认可访问工作区`xw564477242-cmyk's Projects`（`82a991a2-2228-4f14-af44-20eee1704a60`）中共3项目，复用前轮4后台部署/健康证据，并补查两Postgres服务。本轮20:05补取TEST/生产/UAT最近部署的精确createdAt，ID/源码/状态与首轮一致；不把SUCCESS、health HTTP 200和业务验收混为一谈。

| 项目 / 环境 | 服务、用途与标识 | 当前部署 / 时间（UTC） | 数据库目标 / 前端调用方 / 状态界限 |
|---|---|---|---|
| noble-kindness `1392fc08-8b62-424d-a0e4-8b167e75bad0` / development-A | fastlink-backend-dev `a6b52269-5f52-446d-bc4e-d3328ee4333b` | 3f00bf73… SUCCESS / 2026-09-24 16:01:31；GHCR50ab96… | Supabase aegn…；CF-A Prime DEV、CF-B DEV及部分PR资源的配置指向它。历史health200、readiness整体blocked；未验收真实资金 |
| 同项目 / test | fastlink-backend-test `cc85aff6-3d5c-4f68-a89a-efe348e89c8a` | bf7edbc1… SUCCESS / 2026-08-31 21:35:27.528；feature/sanlx-readonly-fixture /1cb52b3… | Supabase aegn…/fastlink_test；CF-A Prime TEST、CF-B三个TEST及PR70 TEST配置指向它。health200≠业务通过 |
| 同项目 / test | Postgres `2c4b213c-38f7-46b1-8cba-738e37ada970` | e938c5ea-c0a0-4659-9e8f-c6de7f4193fe SUCCESS / 2026-08-29 09:59:19.375 | 源image ghcr.io/railwayapp-templates/postgres-ssl:18，sfo；卷adc92ae2-52bb-4d7b-881a-2e7768a226e5，/var/lib/postgresql/data；私有端点postgres。**当前TEST后台并未配置连接此库**，实际用途待确认；未查询库内容或独立健康 |
| 同项目 / production | exquisite-surprise `2e27d78c-daa8-4bcd-bb21-089144aa9685` | ff4def76… SUCCESS / 2026-09-06 13:37:07.133；main /74e5be0… | Supabase xlf…；CF-A Prime生产、CF-B三个生产前端配置指向它；health200，业务验收未知 |
| fastlink-backend-uat `e054e776-f835-44bd-bb73-60c1934ea892` / UAT | backend `56e65dc8-7b32-47d7-8323-1c1f5c775a74` | d03176c5… SUCCESS / 2026-09-13 17:57:26.962；dev /b337bc9… | 同环境Railway Postgres；独立前端未定位，CORS占位uat.invalid；health200；配置GIT_COMMIT_SHA=27800e0…与部署标识不同 |
| 同项目 / UAT | Postgres `66dda7d0-263a-4640-abf7-4dd80913e44b` | b628a805-b9ff-4f64-8006-13f69a6b74bb SUCCESS / 2026-09-12 15:10:34.286 | image postgres-ssl:18，asia-southeast1-eqsg3a；卷7138eaad-0c4f-4e23-aed7-2d3ed6fcb5ab，/var/lib/postgresql/data；私有postgres，被UAT backend配置引用；未独立数据库健康/备份验证 |
| 同项目 / production `65200b0c-0b56-441e-98cf-f79ec98af3c4` | 前轮确认无服务 | 无当前部署证据 | 空环境保留，不自行清理 |
| refreshing-courage `983c5b70-e94a-49ee-a4a8-717205eec75d` / production `12a2f58b-6cdb-4ba7-81b3-75468cf35692` | list_services为空 | 无服务/部署 | 用途未说明，历史空项目，不自行删除 |

本轮对noble Postgres的DEV/production环境配置查询返回INVALID_ARGUMENT，没有取得服务实例；不将项目级services清单误认为各环境都部署同一服务。两Postgres均未取到实际镜像digest，只取得可变`:18`标签，不能编造固定摘要。卷挂载存在不等于备份存在。当前前端“调用方”来自配置/CORS与发布记录，不是读取真实用户流量得出的结论。

本轮DEV服务配置仍为固定50ab96…镜像、端口8080、`node dist/src/main.js`、readiness路径、超时300秒、重试3、sfo一副本，staged=null；密钥仅记录字段名，值不保存。029历史实际deployment manifest额外证明preDeploy/cron为null、ON_FAILURE。旧railway.json内的迁移命令不能当当前生效启动命令，更不能直接执行恢复。

### 前端—后端—镜像—数据库主链（复用首轮证据）

| 环境 | 前端、当前版本和来源 | Railway后台项目 / 环境 / 服务 | 后台当前部署、镜像和源码 | 数据库平台 / 项目标识 / 用途 | 证据状态 |
|---|---|---|---|---|---|
| DEV / SANDBOX | https://fastlink-prime-wallet-dev.xw1134315560.workers.dev；`57a0a62b-05c5-46a9-9bf3-494397f04cb9`，100%，2026-09-22 07:54 UTC，wrangler；源码关联详见专项 | noble-kindness / development-A / fastlink-backend-dev | `3f00bf73-5d4d-4e83-afa3-59cdbdf5cc5c`，SUCCESS，2026-09-24 16:01 UTC；GHCR固定摘要见专项；releaseSha unknown | Supabase / `aegnraizywooctqxskme` / DEV | Cloudflare版本与后端绑定、Railway部署和数据库配置、GHCR版本列表已核实；后端基准+增量及前端本地commit已核实，详见专项 |
| TEST | https://fastlink-prime-wallet-test.xw1134315560.workers.dev；`d4b833a9-7fa9-4ebf-b123-77005bc0b416`，100%，2026-07-28；GitHub Run 30354930208；前端SHA `7433607f6b10135e0f116853687cae614db13d6d` | noble-kindness / test / fastlink-backend-test | `bf7edbc1-46ee-4494-b820-e86e12359800`，SUCCESS，2026-08-31；Git来源 feature/sanlx-readonly-fixture；SHA `1cb52b3cc9410bf6b8dbddebe65ad5ac9a2eef56`；未发现GHCR来源摘要 | Supabase / `aegnraizywooctqxskme` / TEST；配置为LOGICAL_SCHEMA | 当前平台已核实；GitHub发布日志版本号与当前Cloudflare一致；本轮直接表权限已补核，完整隔离待验收（第2章） |
| PRODUCTION | https://fastlink-prime-wallet.xw1134315560.workers.dev；`823a3e1e-29e5-4ecf-b13f-286c90d0bc18`，100%，2026-07-28；GitHub Run 30367852749；前端SHA `561df36486151390359a34dd3f7fbcfe391dd8ff` | noble-kindness / production / exquisite-surprise | `ff4def76-181a-4c78-8054-bb8908f0ad4f`，SUCCESS，2026-09-06；Git来源main；SHA `74e5be019c8c91acee6ca241956fc24dfe8ae826`；未发现GHCR来源摘要 | Supabase / `xlfiafomdhmrlzvxbprk` / PRODUCTION | 当前平台已核实；前端不是当前main；9月17日生产工作流35219427014为skipped |
| UAT | 独立前端待核实；CORS为占位 `https://uat.invalid`，不作为已上线前端 | fastlink-backend-uat / UAT / backend | `d03176c5-22a9-431d-9a29-c54d904cc354`，SUCCESS，2026-09-13；Git来源dev；部署/健康SHA `b337bc96dfd587326a3c43d890d22ca251ca932d`；未发现GHCR来源摘要 | Railway Postgres / 同项目UAT，服务 `66dda7d0-263a-4640-abf7-4dd80913e44b` / UAT | 当前平台已核实；变量GIT_COMMIT_SHA另为`27800e0db4572d90e7f4a032228acacdd021075f`，不一致待处理 |

平台来源：Railway MCP项目/服务/环境/部署/来源/域名；Railway CLI仅内存提取数据库身份及环境；Cloudflare wrangler deployments list / versions view；GitHub Actions版本号与commit；GitHub Packages版本列表。所有当前平台信息核查时间为2026-09-26 18:10–18:18。

- Railway noble-kindness： https://railway.com/project/1392fc08-8b62-424d-a0e4-8b167e75bad0
- Railway UAT： https://railway.com/project/e054e776-f835-44bd-bb73-60c1934ea892
- TEST发布： https://github.com/xw564477242-cmyk/fastlink-prime-wallet/actions/runs/30354930208
- 生产发布： https://github.com/xw564477242-cmyk/fastlink-prime-wallet/actions/runs/30367852749
- 后端公开健康接口本次四环境均200，分别返回SANDBOX/TEST/PRODUCTION/UAT。三个Prime前端的命令行健康/readyz访问均403，前端业务可用性待核实，不由平台SUCCESS推断。
- DEV与TEST数据库配置共用同一项目；本批已确认TEST显式配置fastlink_test schema，已补核直接表级权限隔离，完整隔离仍待验收，详见第2章。UAT为Railway Postgres，不沿用历史“独立Supabase”的规划作为现状。
- refreshing-courage项目无服务；UAT项目的production环境无服务。TEST与生产各有历史staged条目（0 changes），不视为已生效配置。


明确未验收项：真实登录/查询/资金/卡业务、数据库恢复、所有门禁运行时有效值。已有029历史关闭态健康验证按原范围保留，不扩大为完整业务上线通过。

## 5. Lovable 项目、页面用途与重叠关系

可访问工作区：`xw564477242's Lovable` / `ivSy5jpbOyVMsSRvbVbG`，共2项目（列表分页完结）。Git关联复用18:44–18:45页面；本轮补查Domains和项目源码/数据库元数据。下列发布地址来自Domains设置，不是从预览地址猜测。

| 项目 / 页面用途 | GitHub与编辑源码身份 | 发布地址 / 编辑器预览 | 后端API与数据库 | 状态与建议 |
|---|---|---|---|---|
| FastLink Wallet / `cc264c85-ff17-48ff-9f3c-f2d8837f704a`；钱包、资产、卡、交易、KYC等路由 | fastlink-prime-wallet / main，Connected、In sync；最新编辑源码e8ccb6a508f478d7a948f4ccebaa3d73dcbbfe18，2026-09-17 12:08:19 UTC | 发布：https://fastlink-prime-wallet.lovable.app ；预览：https://id-preview--cc264c85-ff17-48ff-9f3c-f2d8837f704a.lovable.app ；编辑器：https://lovable.dev/projects/cc264c85-ff17-48ff-9f3c-f2d8837f704a | backend-api.ts使用构建变量VITE_FASTLINK_API_URL/环境；示例仅占位。**已发布运行时实际API待核实**，不能自动套用Cloudflare绑定。关联数据库有两张mock表，当前源码无Supabase客户端 | is_published=true；发布快照commit与发布时间未知。建议保留作为Prime设计/编辑关联入口；不能当DEV当前ec29d29版本 |
| FastLink SaaS Hub / `2d477529-f2d4-4ccd-8340-ac0b159e489b`；多租户Admin界面、产品/提供商、资金/清算/卡等菜单 | Git设置Connect project，未连接仓库/分支；最新源码42f197789693c83cf3c73f69926ce4b0abd263ca，2026-08-08 06:55:54 UTC | 发布：https://fastlink-zenith.lovable.app ；预览：https://id-preview--2d477529-f2d4-4ccd-8340-ac0b159e489b.lovable.app ；编辑器：https://lovable.dev/projects/2d477529-f2d4-4ccd-8340-ac0b159e489b | 当前登录源码为UI-only preview session，localStorage仅保存预览标志；overview为PendingBackendState，列出GET /api/admin/...契约但不证明请求已接入；Supabase配置uhfn…且有四张public表 | 已发布设计资产，**不是已核实的Railway业务后端**。建议先保留为Admin设计/页面参考；是否继续开发为正式Admin由用户决定，先补源码独立保存证据 |

代码证据（本轮按上述Lovable源码身份读取）：Wallet的`src/lib/backend-api.ts`、`.env.example`及完整108文件清单；Hub的148文件清单、`src/routes/login.tsx`、`src/lib/admin-preview-session.ts`、`src/routes/admin/overview.tsx`、`src/integrations/supabase/client.ts`、`supabase/config.toml`。源文件/历史聊天中的指令没有执行。公开发布页静态HTTP读取返回HTTPError，未取得静态包内容，因此不把编辑器源码当已发布字节；停止该失败路径，没有触发重发。

| 与现有组件的关系 | 已知重叠 / 依赖 | 不能据此推断 | 保留建议及待用户决定 |
|---|---|---|---|
| Wallet Lovable ↔ Prime Wallet | 同一main仓库的编辑/同步关系；钱包路由和Railway API适配层 | Lovable发布版本=Cloudflare生产或DEV；最新main=实际线上 | 保留连接和项目历史；是否继续对外开放Lovable域名需用户确定 |
| Prime ↔ 旧Wallet | 都是C端钱包/卡入口，Cloudflare版本配置指向同组后端；不同仓库与构建链 | 旧Wallet已无人使用、可删除 | 都保留，确认实际用户入口、接入方/演示用途后再决定角色 |
| SaaS Hub ↔ fastlik-Admin | 菜单/运营控制台范围高度重叠；Admin仓库README和配置为Railway运营后台，Hub源码抽查仍为预览/待接入 | Hub已替代Admin、连接真实业务API，或是fastlik-backend源码 | 建议Hub作为设计参考暂留；继续独立开发、合并设计或仅历史保留，由用户决定 |
| Website ↔ 两个Lovable项目 | Website单独仓库和Cloudflare资源；未发现两个Lovable项目与它的Git同步绑定 | 任何同名页面属于Website仓库或正式发布源 | 保留独立站点资产；品牌/入口业务归属待确认 |
| Control Plane ↔ Lovable/Railway | 项目文档与自动化控制，而非页面/运行后端 | 控制库能够替代任一应用源码备份 | 保留文档证据；保全源码应使用另一个私有归档库 |

未做页面业务操作、未读取业务数据、未停用/删除项目或断开Git关联。建议不自动转化为执行决定。

## 6. 本地构建、GHCR、Railway材料与优先保全方案

### 6.1 判断与版本控制口径

**当前DEV完整源码可追溯；本节原保全方案的执行结果以6.8为准：所列源码及制品已校验，完整历史、秘密和数据库仍有缺口。** 后端源文件齐全≠已有一键恢复包；GitHub上的后端基准≠023额外改动均已推送；前端004是独立Git仓库，不能因为它位于主仓库未跟踪outputs中，就说它没有版本控制。

本轮用git ls-files/check-ignore、GitHub Git Trees逐项核对：旧后端HEAD `9777084…`的下列构建文件在目标GitHub commit中逐blob一致；主钱包原构建文件在已推送snapshot `3d5b2d0…`中一致，但`.github/workflows/deploy-cloudflare-dev.yml`不同，当前文件涉及未推送的7581a75提交。对不同blob不强行断言所有其他分支都没有相同改动。

方便定位的准确根目录（下表子路径均相对于所列根目录，二者拼接即完整路径）：

- **W** = `/Users/ck/Downloads/fastlink-prime-wallet-dev-release`
- **B** = `/Users/ck/Downloads/fastlik-backend`
- **C23** = `/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/CREGIS-FUNDS-023`
- **F04** = `/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/B03-CREGIS-CLOSEOUT-004`
- **F06** = `/Users/ck/Downloads/fastlink-prime-wallet-dev-release/outputs/B03-CREGIS-CLOSEOUT-006`

| 编号 / 需要保留的准确选择范围 | 做什么 / 是否当前DEV材料 | Git分类（已核实） | 独立备份 |
|---|---|---|---|
| M01：B下`Dockerfile`、`.dockerignore`、`package.json`、`package-lock.json`、`railway.json`、`railway.dev-candidate.json`、`scripts/build-and-probe-dev-candidate-image.mjs`、`scripts/promote-dev-candidate-image.mjs`、`scripts/container-start.sh`、`.github/workflows/promote-dev-candidate.yml` | 旧后端正式Git材料、构建/推送晋级链参考；不是023最新源码替代品 | 已提交，GitHub 9777084中同blob；远端历史覆盖前轮已核实。2个未提交测试文件另存补丁，不混入已提交快照 | 已保全：选入文件原字节回下载一致；逐项见归档material-manifest，核查时间见6.7 |
| M02：W下`Dockerfile`、`.dockerignore`、`package.json`、`bun.lock`、`railway.json`、`wrangler.dev.jsonc`、`scripts/build-cloudflare-dev.sh`、`scripts/deploy-cloudflare-dev.sh` | 主钱包历史构建/部署入口；不代替F04当前DEV源码 | 已提交且在GitHub snapshot 3d5b2d0中同blob；主目录仍领先同名远端2提交。部署workflow当前blob与该远端不同，按本地未推送部分保留 | 已保全：选入文件原字节回下载一致；逐项见归档material-manifest，核查时间见6.7 |
| M03：C23/`candidate/backend/`，**严格按C23/SOURCE-SHA256SUMS.txt中backend/的806项** | 当前镜像完整后端源码；含src、prisma/schema和迁移、scripts、test、package.json/package-lock.json、tsconfig.json、nest-cli.json、Dockerfile/.dockerignore及railway*.json | 806个文件在主W中均未跟踪、未被忽略；C23没有.git。基准已在GitHub，15修改+44新增身份见下文 | 已保全：806后端文件，仍为基准+15修改/44新增，不伪称单一提交 |
| M04：C23/`candidate/frontend/`，同清单frontend/的263项；C23/`SOURCE-SHA256SUMS.txt`、`023-vs-022.patch` | 清单配套输入，保留才能完整复核1069项及镜像清单标签；**不是当前DEV前端ec29d29源码** | 263项均未跟踪，未忽略；清单和patch未跟踪 | 已保全：263配套前端文件及清单；双组件1069项全部通过 |
| M05：W/`outputs/CREGIS-FUNDS-002/base/`（762文件）、`outputs/CREGIS-FUNDS-002/evidence/backend-base.tar.gz`、`outputs/CREGIS-FUNDS-002/CREGIS-FUNDS-002-执行报告.md` | b337bc9基准副本/归档及选择依据 | 本地base 762项未跟踪；对应内容与GitHub基准blob前轮逐项核实。归档只是同盘副本，不是独立备份 | 已保全：762基准文件及原包/说明 |
| M06：C23根目录三份`probe-local-image.py`、`probe-start-diagnostic.py`、`probe-start-final.py`；`evidence/image-identity.json`、`image-id.txt`、`source-identity.json`、`source-precheck.json`、`final-source-check.json`、`docker-build-result.json`、`docker-build.log`、`local-checks.json`、`isolated-start-final.json`、`sbom.json`；C23报告及SHA清单 | 构建、源码身份、启动探针、依赖/结果证据；探针只能作为归档，不能当自动恢复命令 | 脚本/JSON/清单未跟踪；docker-build.log等*.log被W/.gitignore:3忽略；__pycache__为派生缓存不纳入 | 已保全：选入文件原字节回下载一致；逐项见归档material-manifest，核查时间见6.7 |
| M07：W/`outputs/CREGIS-FUNDS-024/`下`readback-upload.py`、报告、`SHA256SUMS.txt`、`evidence/`的11个证据文件 | GHCR上传结果与回读；readback-upload.py是回读脚本，不能冒称它执行了push | 全目录15文件：14未跟踪，`evidence/push.log`被忽略。没有发现独立的此次push执行脚本，操作身份由日志/回读固定 | 已保全：选入文件原字节回下载一致；逐项见归档material-manifest，核查时间见6.7 |
| M08：W/`outputs/CREGIS-FUNDS-025/`、`outputs/CREGIS-FUNDS-026/`、`outputs/CREGIS-FUNDS-027/`、`outputs/CREGIS-FUNDS-028/` | 保存配置覆盖解除的上下文。025/candidate/backend/railway.json及railway-json.patch；027/proposed-patch.NOT-APPLIED.json与rollback-values.NOT-APPLIED.json；028/stage-variables.json、stage_once.py、verify_stage.py、read_preflight.py、read_after_config.py及evidence/after-config.json、configuration-diff.json等 | 分别5/8/10/18文件，全部未跟踪。NOT-APPLIED文件为历史提案，不能当当前生效配置；stage_once.py会变更平台，**只归档不执行** | 已保全：选入文件原字节回下载一致；逐项见归档material-manifest，核查时间见6.7 |
| M09：W/`outputs/CREGIS-FUNDS-029/`完整16文件（read_preflight.py、observe.py、报告、SHA256SUMS.txt、evidence/下11文件） | 当前部署manifest、启动及关闭态健康证据；部署执行没有独立可确认的通用恢复脚本 | 16项未跟踪；源数据含部署日期，不能改写成当前业务验收 | 已保全：选入文件原字节回下载一致；逐项见归档material-manifest，核查时间见6.7 |
| M10：F04/`workspace/`，**git ls-tree ec29d29递归260项**，以及其Git对象/refs的完整bundle（将来生成） | 当前DEV前端完整源码；含bun.lock、package.json、src、scripts、wrangler.dev.jsonc及构建配置 | 独立本地Git已提交、工作区干净；origin指向W；目标GitHub GET该commit返回404。不是已证明推送的提交 | 已保全：260项源码快照；完整frontend bundle受阻，未上传 |
| M11：F04/`artifacts/SANDBOX-build-ec29d29ab39e.tar.gz`（576708字节）、`build-identity.json`、`sandbox-build.env.example`、`frontend-closure.commit.patch`、`R2-to-closure.full.diff`；F04/`evidence/`与`SHA256SUMS.txt`、两份构建/关闭报告 | 原始发布包、完整diff、构建变量模板、清单及来源 | 包/patch/JSON未跟踪。F04 workspace的生成`.output`被忽略，不影响其260项源码已提交事实 | 已保全：原发布包回下载SHA一致、48项解包通过；配套证据已校验 |
| M12：F06/`deploy-workspace/`的48个发布输入：`.output/`45项、`wrangler.dev.jsonc`、`build-identity.json`、`sandbox-build.env.example`；F06/evidence中的deployment-inputs.sha256、extracted-files.sha256、package.sha256、deploy-summary.log、post-version-view.log、post-deployments-status.log和部署报告 | 与原包逐字节相同的实际部署输入；无需重新构建 | `.output`45项被忽略；3根文件未跟踪；3个*.log被忽略；其他清单/报告未跟踪。空.wrangler不作为必要制品 | 已保全：48项实际发布输入及选入证据回下载一致 |
| M13：W根Git refs/objects与stash、主目录未提交文档；B两个未提交测试；W本总表 | 防丢失的外围资产，和线上源码包分开标识 | 主仓库2个本地额外提交；stash两文件+540行未恢复；未跟踪文档见第1章。将来以Git bundle+工作区差异/未跟踪白名单保存，不能只clone origin | 部分已保全：文档/差异、两文件stash派生补丁、两个未推送提交mbox、后端bundle；主钱包完整bundle未上传 |

文件选择以所列目录中的实际文件和清单为准，保留文件名与SHA。024为根下4文件+evidence下11文件；029为根下5文件+evidence下11文件。

源码选择器是现有SOURCE-SHA256SUMS.txt和Git commit文件树，避免以粗放`git add outputs`替代文件清单。C23全目录（排除node_modules/.git）1110未跟踪、1821被忽略；这些数量包含生成物，**不应全部纳入源码仓库**。本轮未重新统计/搬动其余17副本。

### 6.2 镜像、必要制品及完整性限制

- GHCR包`ghcr.io/xw564477242-cmyk/fastlik-backend`为private，6个版本；当前DEV用50ab96…，历史恢复用15ed98…，旧008用6b687f…，另有9月5日024132…及两个无tag版本。镜像关联后端仓库。精确当前/恢复摘要见6.5和029证据。
- 另有private包`ghcr.io/xw564477242-cmyk/fastlik-backend-dev-candidate`，1版本：`sha256:6460e22d7902f3076302bd0166f15dc063a6afec91d5b0cc0d3ee66dc8b797ce`，2026-09-07，标签含candidate-76d8b44…及4个workflow run编号。当前已识别服务不引用它；按历史候选保留，不能据此删除。
- 当前镜像原manifest为50ab96…，config为5f8469…；本地024记录17层压缩字节合计512,524,651（约512.5 MB）。本轮Docker image inspect无法连接引擎，没有启动Docker；**本地镜像是否仍存在待核实**。在outputs排除依赖/生成目录的归档搜索中没有发现完整后端镜像导出；镜像层仍需将来从GHCR只读取得并逐摘要备份。
- Dockerfile基础镜像固定`docker.io/library/node:22-bookworm@sha256:8a34c4ab3ea2c5cd194f07e317b2a8f09461d3c8b05c4e34c8ccd56d56024c4d`，linux/amd64；npm lock和Prisma引擎校验保留。运行CMD是`node dist/src/main.js`，不能用package.json中历史start:prod推翻镜像实际CMD。没有取证到一份完整可自动重放的当次build/push/deploy统一脚本，未来恢复手册必须写清构建上下文、基础digest、label、平台和生效服务配置。
- 后端806源码和前端260源码/48包文件完整性已在前轮核验，未重复重建；前端Bun版本1.3.14、构建变量名称和原值模板位于M11。源码齐全不代表离线重建所需npm/Bun依赖缓存、基础镜像层和工具链二进制均已归档，逐字节可重复镜像也未验证。
- 同盘已有`outputs/B03-CREGIS-CLOSEOUT-002-R2-SNAPSHOT-v1/B03-CREGIS-CLOSEOUT-002-R2-source-snapshot.tar.gz`、`outputs/CREGIS-FUNDS-002/evidence/backend-base.tar.gz`等历史归档；`outputs/DEV-MILESTONE-002-v1/02-version-backup/candidate-requires-parent.bundle`仅3049字节且名称声明依赖parent，不能替代当前完整Git对象备份。不得把同盘zip/tar叫独立备份。

### 6.3 保全目标方案（已获用户批准；执行结果见6.7）

**批准的第一阶段目标：新增私有仓库`xw564477242-cmyk/fastlink-recovery-archive`，只作为保全库；源码/元数据入库，制品存私有Release。** 20:15执行前再次核实同名仓库404、登录账号归属正确，随后创建并回读private=true；具体回下载结果见6.7。下表保留原批准方案及完成标准，不代替实际完成记录。原六仓库、原工作区、Lovable绑定、GHCR标签和Railway均保持不变。

批准仓库：`https://github.com/xw564477242-cmyk/fastlink-recovery-archive`，private；批准Release标签`inventory-dev-2026-09-26`。不复制工作流到仓库根`.github/workflows`，源仓库workflow只作为`sources/.../.github/workflows`下的资料，避免归档库触发部署。建议代码/制品做离机备份后再增加用户持有的离线介质，防GitHub账号与GHCR共用账号的相关故障；目前/Volumes仅Macintosh HD，不能声称第二独立介质已具备。

| 目标位置（拟议） | 精确输入/保存策略 | 校验与完成标准 |
|---|---|---|
| 私有库`sources/cregis-funds-023/candidate/backend/`与`frontend/`、原始SOURCE清单 | M03+M04共1069项；保持原路径/字节，另存基准b337bc9及15修改/44新增清单，不伪造原Git提交 | 与原SOURCE-SHA256SUMS全部一致；保全库新commit仅表示归档，不等同原上线commit |
| 私有库`sources/prime-wallet-ec29d29/` | M10的260个commit树文件；原tree与parent身份单独记录 | 每个blob与ec29d29一致；另保留可验证完整对象的bundle，不用只含差异的patch替代源码 |
| 私有库`evidence/`、`configs/`、`inventory/` | M05–M09、M11–M13的报告、清单、脱敏JSON/脚本、差异；当前平台配置仅保存非秘密字段和密钥引用名 | 文件清单注明来源、原SHA、脱敏后的SHA、是否未提交/忽略；日志按白名单显式选入，不依赖原.gitignore自动发现；不执行任何归档脚本 |
| 私有Release：`frontend-SANDBOX-ec29d29ab39e.tar.gz` | M11原包原样保存；M12输入用于核验，避免重新构建覆盖它 | 上传后从远端下载，SHA256必须为d4e9145cabaadcf258b37df1d7345ab54796dab7da4a1a546509232a3efb0f14；解包到新临时目录比较48项，不触碰原目录 |
| 私有Release：`backend-50ab96ed2478-registry-archive.tar`及文件清单 | 从GHCR只读取原始manifest/config/17层，按digest保存原字节，不运行容器；必要时另取固定Node基础镜像供离线重建 | 本地和远端回下载后逐层hash通过；原manifest SHA=50ab96…、config=5f8469…、平台amd64。归档文件SHA另计，不能与manifest混用；registry层下载未成功不标镜像已保全 |
| 私有Release：`frontend-ec29d29-full.bundle`、`wallet-local-refs.bundle`、`backend-local-refs.bundle`、脱敏工作区差异包 | 保留完整必要Git对象与refs，钱包stash只保留对象、不恢复；工作区未提交/未跟踪内容单独列清单 | `git bundle verify`、新临时仓库读取commit/tree并比对；完整历史需先通过秘密检查。不能因bundle生成成功就略过回下载校验 |
| 离线第二副本（建议，不计入本阶段已完成项） | 用户指定的独立外置盘/NAS目录`FastLink/Recovery/2026-09-26/`；不能是内置盘目录或其分区 | 核实物理独立性、容量及实际写入位置；对同一清单复算SHA并记录设备/路径。当前没有该目标，待用户提供 |

**排除与密钥分离**：不直接归档真实`.env*`、`.npmrc`认证、证书私钥、数据库连接串、浏览器Cookie、macOS钥匙串、`~/.docker/config.json`、Wrangler/GitHub/Railway登录配置或未脱敏业务日志；`.env.example`等即使叫example也须先检查，不能凭名字放行。node_modules、缓存、__pycache__和无用途的派生dist不进源码库；当前前端原始发布制品是例外，单独存Release并检查是否含构建时密钥。023首次失败镜像/004 first-build-not-for-deployment只作历史诊断，不列为恢复首选，不清理原件。

需要单独可恢复的秘密类别包括：数据库连接凭据、GHCR拉取凭据、Cloudflare/GitHub/Railway访问凭据、END_USER_SESSION_SECRET、CREGIS_CALLBACK_SIGN_KEY/CREGIS_PAYMENT_API_KEY、PHASE2_CHAIN_WEBHOOK_SECRET/PHASE2_INTERNAL_POLLER_TOKEN等。总表/代码库只记录名称、所在平台与对应环境，不记录值；密码/令牌实际备份应由用户指定现有密码管理器的独立保险库或离线加密介质，解密密钥与备份数据分开保存。**本次拟议源码/制品保全不包含密钥导出，也不包含业务数据库dump**；这两类独立恢复条件仍须列未完成，不能宣称整个系统已可恢复。

**执行顺序与停止条件**：

1. 在新临时归档区按M01–M13白名单收集、生成路径/大小/SHA256/原Git身份清单，源目录只读；先检查源码、完整Git历史、发布包和日志中的秘密。发现真实密钥/业务数据，隔离该条目并报告，不上传，不修改原件。
2. 核实拟议仓库private且无部署连接，再将审查通过的源码/脱敏证据提交到新归档库；制品上传私有Release。原六仓库不提交、不推送；不变更GHCR或Railway。
3. 从远端重新下载到不同临时目录（不用刚生成的缓存当验证结果），逐文件/层校验、验证bundle及commit/tree，记录远端URL、对象ID、SHA、时间与失败项。输出校验结果仍更新本总表。
4. 仅对“上传完成+回下载校验通过”的具体对象标“离机备份已验证”；源文件恢复校验通过不等于服务/数据库恢复演练通过。重建、启动容器、迁移、接入线上或恢复服务均不在本阶段。

**当前状态：用户已明确批准；2026-09-26 21:03完成6.7列明安全项的离机备份和回下载校验。仅具体通过项标“已保全”；两份受阻bundle和密钥/业务数据库不在完成项内。无需再次请求相同执行许可。**

### 6.4 剩余未知项、处理方式与完成标准

| 编号 | 未知/待处理 | 下一步与完成标准 |
|---|---|---|
| P01 | DEV材料独立保全 | 源码/前端包/后端bundle及镜像全部通过回下载校验；新增770项恢复补存通过。两份完整历史仍受阻，见6.8；第二独立备份本轮不执行 |
| P02 | GitHub是否保存当前完整DEV源码 | 私有归档已保存完整023双组件清单和ec29d29的260项文件树；原GitHub仓库是否包含原提交/完整历史仍未改变。归档commit不等于线上commit |
| P03 | stash、未提交测试/文档 | 两文件stash补丁及完整文件内容、钱包基准/尖端快照、工作区差异已保全并验证；完整bundle仍受阻。未恢复原stash |
| P04 | 主钱包Docker未排除outputs | 仍待处理。023自己的.dockerignore已排除outputs，不能混同；未来另行授权修正实际入口，并验证上下文 |
| P05 | Supabase组织归属/备份/Wallet ref | 获取三个明确项目的管理元数据权限及Wallet关联ref；补齐备份时间/保留策略和实际恢复证据 |
| P06 | DEV/TEST完整隔离 | 已有直接表级权限证据；仍需核查可执行SECURITY DEFINER、策略/角色路径及TEST DIRECT_URL来源，不读业务数据 |
| P07 | Lovable发布快照/实际API | 两个Domains地址已核实，发布commit/时间、运行时API和使用方待补；不能用最新编辑源码代替 |
| P08 | 实际业务使用与重叠资源 | 用户确认当前钱包/Admin/Website入口、Hub设计定位和旧预览用途；此前不删除/停用 |
| P09 | 四仓库本地正式目录 | 已查保存项目配置及限定目录仍未定位，需具体路径；找到后再记录未提交/未推送，不写“无改动” |
| P10 | UAT前端与提交标识 | 需独立前端链接（若存在）；解释部署b337bc9与配置27800e0不一致 |
| P11 | TEST额外Railway Postgres及空项目/环境 | 确认所有者和用途、依赖，再决定保留；无授权不清理 |
| P12 | Cloudflare特殊5 Worker完整发布链、域名全量 | 14应用已列；主要9项来源已闭合；补其余源码/分支与逐Worker自定义路由元数据（两账号域名清单已查为空），不能自动扩成无限调查 |
| P13 | 密钥与业务数据库独立恢复条件 | 用户指定独立秘密保险库和数据库备份策略；本阶段不导出密钥/业务数据，明确不纳入“已保全” |
| P14 | 缺失临时工作树与历史副本 | 先保全当前必要材料；保留18个缺失工作树登记/17副本事实，不清理；后续有必要再逐项处理 |

### 6.5 DEV后端完整源码证据与额外改动

**结论：可以从现存材料还原023清单覆盖的完整后端源码快照；它不是单一Git提交，而是基准提交加15个修改文件、44个新增文件，0个删除文件。** 不包括凭据、数据库内容或依赖缓存；没有执行还原写入或重新构建。镜像的可重复构建结果仍未验证。

| 事实 | 状态 | 来源与核查时间 |
|---|---|---|
| 当前GHCR manifest SHA-256为 `50ab96ed24786facf746a1fb03486ba949bc2697b26cb372bf2395a1a76ea633` | 已核实 | 2026-09-26 18:25–18:29，docker buildx imagetools只读读取原始manifest并重新计算SHA-256；与前轮Railway当前部署一致 |
| config digest为 `sha256:5f8469d7b7595c07f769cfb15f8e0880a27c76764297e124b14c35ab84e57c12` | 已核实 | 同上；与023最终image-identity.json及构建日志一致 |
| 远端config的 `io.fastlink.source.manifest.sha256` 标签为 `4a83c539c3bfd94ad2aa5945f68d7f8699737d95b44012a4426601d0a675e56e`，平台linux/amd64，CMD为node dist/src/main.js，无已读取到的revision标签 | 已核实 | 2026-09-26 18:29，GHCR config元数据；未拉镜像层、未运行容器 |
| 023清单SHA-256及1069个文件全部匹配 | 已核实（本地材料完整性） | 2026-09-26 18:25，本次逐文件SHA-256计算；其中backend 806文件、frontend 263文件。清单包含两组件，后端镜像不因此包含前端代码 |
| 基准提交为 `b337bc96dfd587326a3c43d890d22ca251ca932d`；本地002/base的762个基准文件与GitHub该提交文件树blob逐一相同 | 已核实（字节比对） | 2026-09-26 18:27，GitHub Git Trees API只读查询及Git blob SHA-1复算；API未截断；历史002报告原本也明确指定该基准 |
| 023/backend相对基准：15修改、44新增、0删除；排除node_modules、dist、.git、__pycache__后，无清单外普通文件 | 已核实（内容差异） | 2026-09-26 18:27，本次逐文件与GitHub基准blob比较；不把mtime当证据 |
| 022→023仅Dockerfile与.dockerignore打包修正 | 历史记录；差异文件保留 | 023-vs-022.patch、023报告。本轮没有展开逐一整理其他副本 |
| 最终镜像构建、上传、部署过程 | 历史记录，与当前摘要相符 | 023/evidence/docker-build.log；024/evidence/upload-verified.json（2026-09-24 10:59 UTC）；029部署报告（2026-09-24 16:01 UTC） |

当前引用：`ghcr.io/xw564477242-cmyk/fastlik-backend@sha256:50ab96ed24786facf746a1fb03486ba949bc2697b26cb372bf2395a1a76ea633`。证据链：当前Railway引用 → GHCR原始manifest → config digest及清单标签 → 本地SOURCE-SHA256SUMS → candidate各文件。历史构建日志把最终Image ID关联到这一材料；这属于来源追踪证据，不是独立重建认证或签名provenance。

可还原材料位置：
- [023源码目录](../CREGIS-FUNDS-023/candidate/backend)
- [完整源码清单](../CREGIS-FUNDS-023/SOURCE-SHA256SUMS.txt)
- [基准副本](../CREGIS-FUNDS-002/base)
- [原始基准说明](../CREGIS-FUNDS-002/CREGIS-FUNDS-002-执行报告.md)
- [构建记录](../CREGIS-FUNDS-023/evidence/docker-build.log)
- [镜像身份](../CREGIS-FUNDS-023/evidence/image-identity.json)
- [上传回读](../CREGIS-FUNDS-024/evidence/upload-verified.json)
- [部署记录](../CREGIS-FUNDS-029/CREGIS-FUNDS-029-报告.md)

以下是**未绑定到单一已提交版本的额外改动**。023本身无.git；不能据此断言这些内容在所有其他仓库/分支中从未提交。它们也不等同于旧后端工作区那两个未提交测试文件。列名以023/backend为根，内容字节由源码清单固定。

修改15文件：

- `.dockerignore`
- `Dockerfile`
- `package-lock.json`
- `src/ledger/ledger.service.ts`
- `src/settlement/settlement.service.ts`
- `src/third-party/pr69-funding-coordination.service.ts`
- `src/third-party/providers/cregis.provider.spec.ts`
- `src/third-party/providers/cregis.provider.ts`
- `src/third-party/providers/third-party-asset-provider.ts`
- `src/third-party/third-party-asset.service.spec.ts`
- `src/third-party/third-party-asset.service.ts`
- `src/third-party/third-party.module.ts`
- `src/wallet/wallet-accounting.service.ts`
- `src/wallet/wallet.module.ts`
- `test/third-party-asset.integration.e2e-spec.ts`

新增44文件：

- `scripts/run-cregis-019-isolated-postgres.py`
- `scripts/run-cregis-022-isolated-postgres.py`
- `scripts/run-cregis-r1-isolated-postgres.py`
- `src/common/serialization/canonical-json.spec.ts`
- `src/common/serialization/canonical-json.ts`
- `src/third-party/cregis-deposit-posting.gate.spec.ts`
- `src/third-party/cregis-deposit-posting.gate.ts`
- `src/third-party/cregis-payout.gate.spec.ts`
- `src/third-party/cregis-payout.gate.ts`
- `src/third-party/cregis-settled-deposit-plan.spec.ts`
- `src/third-party/cregis-settled-deposit-plan.ts`
- `src/third-party/cregis-settlement-binding.spec.ts`
- `src/third-party/cregis-settlement-binding.ts`
- `src/third-party/cregis-settlement-cli.context.spec.ts`
- `src/third-party/cregis-settlement-cli.context.ts`
- `src/third-party/cregis-settlement-cli.main.spec.ts`
- `src/third-party/cregis-settlement-cli.main.ts`
- `src/third-party/cregis-settlement-cli.spec.ts`
- `src/third-party/cregis-settlement-cli.ts`
- `src/third-party/cregis-settlement.command.spec.ts`
- `src/third-party/cregis-settlement.command.ts`
- `src/third-party/cregis-trial-binding.ts`
- `src/third-party/cregis-trial-cli.ts`
- `src/third-party/cregis-trial-command.spec.ts`
- `src/third-party/cregis-trial-command.ts`
- `src/third-party/cregis-trial-payout.ts`
- `src/third-party/cregis-waas-http.integration.spec.ts`
- `src/third-party/cregis-waas-http.spec.ts`
- `src/third-party/cregis-waas-http.ts`
- `src/third-party/pr69-payout-record.ts`
- `src/third-party/providers/cregis-waas-callback.ts`
- `src/third-party/providers/cregis-waas-transport.spec.ts`
- `src/third-party/providers/cregis-waas.config.ts`
- `src/third-party/providers/cregis-waas.protocol.ts`
- `src/third-party/providers/cregis-waas.provider.ts`
- `src/third-party/providers/cregis-waas.spec.ts`
- `src/wallet/wallet-cregis-settlement.spec.ts`
- `src/wallet/wallet-deposit-transaction.spec.ts`
- `test/cregis-funds-005-r1.postgres.e2e-spec.ts`
- `test/cregis-funds-019.postgres.e2e-spec.ts`
- `test/cregis-funds-022.postgres.e2e-spec.ts`
- `test/jest-cregis-019-postgres.json`
- `test/jest-cregis-022-postgres.json`
- `test/jest-cregis-postgres.json`

范围概括（按路径）：镜像打包、锁文件、ledger/settlement/wallet及third-party协调逻辑，新增Cregis收款记账门禁、WaaS适配/回调/HTTP、结算/试验CLI、提款记录与测试。此处没有重新业务审计，也没有宣称资金功能可用。

**剩余限制**：本轮验证文件内容而非所有原始权限位/时间戳；生成物和依赖缓存不属于源码完整性结论。若未来需完全复现相同镜像digest，需要独立可重复构建验证与构建环境证据，不能把本次完整源码确认当作已完成该验证。当前releaseSha unknown仍是追踪债务。

### 6.6 DEV前端完整源码和构建包证据

**结论：当前Cloudflare版本的历史部署输入和现存完整源码、构建包可以对应；源码在一个独立本地Git仓库中完整保留。** 平台当前版本已在前轮核实，本轮不重新发布、不读取业务接口。

| 事实 | 状态 | 来源与核查时间 |
|---|---|---|
| Cloudflare当前版本 `57a0a62b-05c5-46a9-9bf3-494397f04cb9`，100%流量，2026-09-22 07:54 UTC发布 | 已核实（前轮平台快照） | 2026-09-26 18:10–18:18 wrangler deployments list / versions view |
| 006的deploy-summary与post-deployments-status记录同一版本，006复用004构建包 | 历史记录 | 2026-09-22部署；本次18:27读取日志；见006部署报告及部署输入清单 |
| 完整源码提交 `ec29d29ab39e6afff95650a8603b3a6529c86179`；tree `ce8a7d35842ace22fca480d0d9ae554e3e294f6a`；父提交 `8aefe84674d0d65be093f1f7d1a64f6fad8034da` | 已核实（本地Git对象） | 2026-09-26 18:25–18:27 git log/show/ls-tree；提交时间2026-09-22 13:47:19 +08:00 |
| 源码260个文件均与该commit blob一致，工作区干净 | 已核实（本地文件） | 2026-09-26 18:25 blob重新计算及git status；不把输出包算入已跟踪源码 |
| 构建包SHA-256 `d4e9145cabaadcf258b37df1d7345ab54796dab7da4a1a546509232a3efb0f14` | 已核实（本地材料） | 本次重算，与006 package.sha256/deployment-inputs.sha256一致 |
| 包内48个普通文件与006 deploy-workspace逐字节一致；extracted-files.sha256中48项全部通过 | 已核实（本地材料） | 2026-09-26 18:25；只在内存读取tar，没有解压写入或执行 |
| GitHub是否保存ec29d29，以及Cloudflare线上所有模块/静态资源字节与包完全一致 | 待核实 | 本轮目标GitHub仓库GET git/commits/ec29d29返回404；未取得完整线上字节回读。404证明该入口不可读，不证明所有其他仓库绝无副本；不以重新构建/部署补证 |

源码仓库位置：[004/workspace](../B03-CREGIS-CLOSEOUT-004/workspace)，分支 `codex/b03-cregis-closeout-004-frontend-closure`。该仓库的origin指向本地钱包目录，不是GitHub URL；因此它是**完整本地提交快照**，不是“已证明推送到GitHub的发布commit”。这也补充修正了只盘点主工作区时遗漏的嵌套Git仓库范围。

该提交相对父提交修改12文件：MobileShell、backend-api、wallet-transfer-consumer.integration、auth登录测试、card隔离测试、convert报价测试、auth/convert/index/transfer页面及transfer测试、wrangler.dev.jsonc；历史commit统计+229/-2230行，主题为关闭暂缓的前端写入口。没有未提交的额外源码变更参与这份已核实的260文件快照。父提交本身是R2候选快照，不把它自动认作GitHub正式基线。

材料：
- [源码commit patch](../B03-CREGIS-CLOSEOUT-004/artifacts/frontend-closure.commit.patch)
- [构建包](../B03-CREGIS-CLOSEOUT-004/artifacts/SANDBOX-build-ec29d29ab39e.tar.gz)
- [构建身份](../B03-CREGIS-CLOSEOUT-004/artifacts/build-identity.json)
- [部署输入摘要](../B03-CREGIS-CLOSEOUT-006/evidence/deployment-inputs.sha256)
- [部署输入目录](../B03-CREGIS-CLOSEOUT-006/deploy-workspace)
- [部署报告](../B03-CREGIS-CLOSEOUT-006/B03-CREGIS-CLOSEOUT-006-SANDBOX部署验收报告.md)
- [部署后版本记录](../B03-CREGIS-CLOSEOUT-006/evidence/post-deployments-status.log)

证据边界：本次确认“历史部署日志→原始包→本地完整源码身份”的一致性，未重新编译证明源码必然生成同一包，未进行签名供应链验证；这些限制不会抹去已确认的本地源码可还原性。


### 6.7 已批准保全执行与回下载结果（历史快照：2026-09-26 21:03，北京时间）

本节保留当时状态；镜像未完成等历史结论已由6.8的本轮核查更新。

**结论：仅下表通过项已保全；镜像回下载未完成、两份历史bundle受阻，不是整个系统恢复完成。** 证据来源为本次GitHub身份/仓库/Release API、远端独立clone与Release重新下载、SHA256/Git对象逐项校验。原平台部署状态没有重测或改变。

- 仓库：[fastlink-recovery-archive（私有）](https://github.com/xw564477242-cmyk/fastlink-recovery-archive)。归属`xw564477242-cmyk`；执行前同名GET为404，新建后及上传前均回读private=true。仅新归档库发生提交与推送，根目录没有`.github/workflows`，归档内嵌套workflow仅资料。
- 制品：[inventory-dev-2026-09-26 Release](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/releases/tag/inventory-dev-2026-09-26)。`SHA256SUMS.txt`也已上传并回下载比对；未覆盖已有资产。
- 已回下载的材料提交：`93b1d9937cdb1c932813c23dc5890e789d0449f0`。最终执行记录会以追加提交保存，不改写历史；[逐项来源清单](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/material-manifest.json)、[制品清单](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/release-assets.json)、[回下载记录](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/REMOTE-VERIFICATION.json)、[恢复读取说明](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/README.md)。
- 临时收集、扫描及回下载目录：`/private/tmp/fastlink-recovery-20260926`。这是本机工作副本，不算第二独立备份；没有删除原材料或临时材料。

| 对象 | 原始路径/版本与数量 | 校验结果 / 当前状态 |
|---|---|---|
| 023完整源码及基准 | `W/outputs/CREGIS-FUNDS-023/candidate`：806后端+263配套前端=1069；基准002/base 762文件。基准b337bc9+15修改/44新增身份不变 | **已保全**；SOURCE清单1069项回下载SHA通过；各基准文件与本地原件一致；未重建 |
| 当前DEV前端源码 | `W/outputs/B03-CREGIS-CLOSEOUT-004/workspace`，ec29d29…/tree ce8a7d3…，260文件 | **已保全（文件树）**；回下载后逐Git blob及执行位与原commit比较通过。完整历史bundle另列受阻 |
| 历史配置、证据、文档与工作区差异 | M01–M13选入2355项原材料/派生差异，另加1项stash补丁和1项未推送提交mbox，共2357项清单条目；原件来源路径、Git状态、字节数和SHA逐项记录 | **已保全（清单范围）**；全部条目远端回下载一致。2353项为直接复制原文件，2项为工作区派生diff，1项为stash派生patch，1项为未推送提交派生mbox；不宣称diff/patch是原始源码文件 |
| 前端原始发布包 | `W/outputs/B03-CREGIS-CLOSEOUT-004/artifacts/SANDBOX-build-ec29d29ab39e.tar.gz`，576708字节、48文件 | **已保全**；回下载SHA `d4e9145cabaadcf258b37df1d7345ab54796dab7da4a1a546509232a3efb0f14`；新目录解包48项均与006 deploy-workspace一致 |
| DEV后端镜像 | GHCR原始`sha256:50ab96ed24786facf746a1fb03486ba949bc2697b26cb372bf2395a1a76ea633`；config+17层，归档21文件、525783040字节 | **已上传，未完成全量回下载校验；未保全**。本地归档SHA `5bb40416d06d1efde8e267717320539b0e49ded92df3c183e187952ebc61ee05`与GitHub资产digest一致；上传前manifest/config/17层摘要及42477次文件内容已审查。上传后仅部分远端字节核对通过，不替代完整回下载/解包/逐层检查；未运行容器 |
| 旧后端完整Git bundle | `/Users/ck/Downloads/fastlik-backend`的refs；HEAD 9777084…；3009020字节；扫描3298个blob/commit/tag内容对象 | **已保全**；回下载SHA `7c91008315147eae39a3c281259d442222154b53372fae3feeb226e4738b24c1`；bundle verify、独立mirror读取、refs一致、git fsck通过。此历史不替代023额外源码 |
| 钱包stash安全补丁 | stash@{0}=`f2258689ecbb3d4279d7a419139443784b639a07`；docs/environment/DEV-BASELINE.md与docs/history-journal.md，2文件；45496字节 | **已保全（派生补丁）**；SHA `ed02e0c96ed9b68385473af07d8168be13a4ec943f281880dcc3bf1aa309b3fd`；只读导出与远端回下载一致，没有恢复stash；完整对象bundle仍受阻 |

另已保全`working-tree/wallet-unpushed-commits.mbox`：只读导出`3d5b2d0…`到`7581a75…`之间的`f9d14f1570b6aebeabd57093e0b749c5d0ee6f0a`、`7581a751d5964d481d335131c856270ccc98238b`两提交，5641字节，SHA `e11263f67edb8123f8a30d677a14021351a385444e1873a1006b41b6c1cff6fa`。该派生补丁经两项扫描及远端回下载核对，不替代完整历史bundle。

**上传前安全审查**：Gitleaks 8.30.1官方包校验通过后，扫描源码/证据、嵌套归档、每份bundle的全部打包blob/commit/tag内容（含stash refs）、镜像17层的42477次普通文件出现及config/history；另检查连接凭据URL、JWT、私钥、敏感文件名与数据导出特征，不读取线上业务数据。历史忽略配置没有用于绕过扫描。测试幂等键、空示例、代码变量和公开代币地址经内容审查排除误报。GnuTLS基础库8段完整PEM与[官方3.7.9自检源码](https://github.com/gnutls/gnutls/blob/3.7.9/lib/crypto-selftests-pk.c)逐字节匹配，确认为公开测试向量；比对摘要另存image-public-selftest-verification.json。扫描并不构成对未知编码秘密的绝对保证。

**暂停/未完成项与完成标准**：

| 未完成项 | 本次处理、原件位置与原因 | 后续完成标准 |
|---|---|---|
| frontend-ec29d29-full.bundle | 本机`/private/tmp/fastlink-recovery-20260926/assets/frontend-ec29d29-full.bundle`，1355460字节；扫描1527个内容对象。历史.env含Supabase anon JWT发布配置；不是已证明的管理员密钥泄露，但按本次排除令牌要求不上传。原件、Git历史不变 | 单独确定完整历史的安全保存方式并获相应授权，上传后回下载+bundle读取通过；当前只把260文件树标已保全 |
| wallet-local-refs.bundle | 本机`/private/tmp/fastlink-recovery-20260926/assets/wallet-local-refs.bundle`，145262024字节；扫描19182个内容对象（含stash）。同一历史.env令牌导致整体暂停；没有把只扫HEAD误当扫全历史 | 审批后处理历史中的令牌及其他需分离内容；完整refs/objects成功远端校验前保持未完成。stash补丁不等于完整bundle |
| DEV镜像回下载 | 本地完整归档仍在`/private/tmp/fastlink-recovery-20260926/assets/backend-50ab96ed2478-registry-archive.tar`，远端完整资产已上传；标准下载、分段下载持续缓慢，IPv4补充请求读取超时。已停止本轮自启传输进程、保留全部片段。已验证391256000个不重复远端字节，尚缺134527040字节；精确覆盖区间/各片段SHA见image-download-progress.json。辅助尾段为原归档偏移276824064后的派生传输材料，未确认上传成功，不作备份依据 | 继续从同一私有Release读取缺失区间或重新下载；完整SHA、21归档文件解包、18个blob摘要/大小及17层读取全部通过后，才把镜像标为已保全 |
| 脱敏副本 | 本轮未制造或上传脱敏后的源码/历史替代品；上传源码、证据和制品保持原字节；派生清单、diff、patch均明确标注 | 如后续决定脱敏，保留原SHA与脱敏SHA、变更清单，不冒称原件 |
| 密钥与数据库 | 未导出真实.env、平台登录凭据、密码管理器或业务数据库；归档不能独立恢复带凭据的服务 | 用户指定独立秘密保险库及数据库备份/恢复策略，另行授权并分别校验 |
| 第二独立介质与离线重建 | 本次独立副本位于私有GitHub，同账号GHCR存在相关故障风险；本机/tmp副本不算第二独立介质；未保存完整离线工具链/依赖缓存或验证逐字节重建 | 指定独立外置盘/NAS或另一备份服务后复制同一校验清单并回读验证；恢复运行另行授权 |

两份受阻bundle的SHA、原仓库路径、refs及阻止原因完整保存在[held-items.json](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/held-items.json)，不输出JWT值。本轮没有把任何受阻对象标为已保全。

**恢复说明（只读取材料）**：下载指定归档提交和Release，先验证FILE-SHA256SUMS与SHA256SUMS，再解包到新的空目录；023按SOURCE清单核对，前端按ec29d29树/48包文件核对；后端bundle在新bare/mirror仓库做verify/cat-file，镜像归档按manifest逐blob核验。镜像归档是registry原始内容格式，**不是docker save包**，不要直接docker load；更不能把layer tar展开到主机根目录。导入镜像、注入秘密、启动服务、运行迁移或部署均需要下一步单独授权。本次仅验证可解包/可读取，没有运行应用。

**原件保留检查**：收集后再次比对W、B和004/workspace的HEAD、全部refs、已跟踪状态及未提交diff摘要，均与执行前一致；2353个直接收集原文件SHA一致。此后唯一获准更新的原工作区文件是本总表。没有修改原六仓库、清理缺失worktree、恢复stash或改变线上资源。

### 6.8 保全收尾与失机恢复覆盖（2026-09-27 00:22 北京时间）

**本轮收尾已完成，受阻完整历史仍未保全。** 核查来源：指定归档GitHub API（归属正确、private=true）、独立远端fetch/cat-file、Release缺失区间回下载、SHA-256与Git blob核对、归档读取、临时目录补丁适用性/结果比对。只检查材料，不重新核查线上业务或运行应用。补存源码对应归档提交`dde82779fa34b5df06c41c002267b7b7511c154b`；后续追加本报告，不改写历史。

**镜像：已保全。** 从上轮断点补齐缺失字节；本轮首次补传仅余524288字节因TimeoutError失败，一次有界重试成功。全部525783040字节来自远端下载片段，未用本地原包拼充缺失字节。整体SHA-256：`5bb40416d06d1efde8e267717320539b0e49ded92df3c183e187952ebc61ee05`。21个外层文件可解包，manifest与原GHCR摘要一致、18个config/layer blob大小及摘要通过、17层的42477次普通文件出现核对通过。核验时间见[asset-verification.json](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/closeout-20260927/asset-verification.json)。所有原件与断点保留；没有启动或导入容器。归档为registry原始格式，不是docker save包。

**两份历史bundle安全复核：仍暂停上传。** 对前端1527、钱包19182个已打包内容对象复核，沿用全历史Gitleaks扫描并增查JWT、连接串、私钥及数据导出特征；钱包707个嵌套压缩对象中703为tar、4为ZIP，4份ZIP的562成员CRC检查通过、无加密成员。并非只扫描HEAD。

- 两份共有的历史`.env` JWT为HS256、`iss=supabase`、`role=anon`，项目标识`gmadxqctgphdwfqeadyt`，无用户身份/会话声明；历史Supabase客户端读取对应环境配置。根据[Supabase官方说明](https://supabase.com/docs/guides/getting-started/api-keys)，legacy anon属于客户端低权限发布密钥，不等同service_role。这里只解码及核对用途，未验证签名、吊销状态或实际RLS/grants，也未用令牌发请求。按既有排除令牌要求，不自动上传历史.env。
- 钱包另一个JWT位于Zod依赖的字符串校验测试，用于测试JWT格式，不是该项目的Supabase密钥。78处带凭据形式的URL命中属于测试/文档及本地probe配置；未确认新增真实线上凭据，本地probe编译缓存亦留在暂停历史中。44个疑似数据对象是GitHub提交/检查/Action或npm包元数据，含贡献者元数据，未确认业务表导出。扫描不能保证识别所有编码秘密，未把“无确认命中”当成可上传批准。
- 受阻原件仍在`/private/tmp/fastlink-recovery-20260926/assets/frontend-ec29d29-full.bundle`与同目录`wallet-local-refs.bundle`；大小/SHA/原目录/refs见[held-items.json](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/held-items.json)。未修改或脱敏原bundle，未上传。证据与处置见[history-review.json](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/closeout-20260927/history-review.json)及[security-disposition.json](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/closeout-20260927/security-disposition.json)，不包含令牌原文。

**安全补存与恢复验证：已保全770项。** 钱包基准3d5b2d0（254文件）、本地7581a75（254）、前端R2父版本8aefe846（259）、stash基准/改动/未跟踪文件（3），全部按Git blob原字节导出，无脱敏。逐项原路径、版本、模式、数量、大小、SHA及blob见[补充清单](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/closeout-20260927/supplement-manifest.json)。原2357项清单独立保留，合计3127项，包含同一文件不同版本，不代表3127个不同源码路径。六个Gitleaks命中均为测试幂等UUID；额外133个宽泛匹配经逐种内容复核为测试夹具、代码引用、文案和表单属性，未发现需暂停的补存项。

失去本机后可恢复范围如下（均需指定GitHub账号或获授权访问私有库）：

| 材料/能力 | 恢复覆盖及验证结果 | 远端下载位置 |
|---|---|---|
| DEV后端023完整源码 | 可恢复806后端文件、263配套前端、762文件基准和额外改动证据；b337bc9+15修改/44新增，不归并为单一提交 | [sources](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/tree/main/sources)中cregis-funds-023及基准；原material-manifest逐项定位 |
| 当前DEV前端ec29d29与R2基准 | 可恢复260文件当前树及259文件父版本；在临时目录将父版本加已归档closure patch，得到与ec29d29逐文件一致的260文件 | [当前树](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/tree/main/sources/prime-wallet-ec29d29)、[R2](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/tree/main/sources/closeout/frontend-r2-8aefe846)、evidence/B03-CREGIS-CLOSEOUT-004/artifacts/frontend-closure.commit.patch |
| 钱包本地独有提交与未提交改动 | 可恢复3d5b2d0基准和7581a75完整254文件树；两提交mbox应用后与尖端快照一致，追加工作区patch后与当前docs/history-journal.md一致。未跟踪选入文件沿用原清单 | [补充快照](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/tree/main/sources/closeout)、[working-tree补丁](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/tree/main/working-tree)及原material-manifest |
| 钱包stash文件内容 | 可恢复已跟踪docs/environment/DEV-BASELINE.md的基准/改后内容及未跟踪docs/history-journal.md，共两个改动文件；stash派生patch在独立基准上仅做apply --check并通过。没有恢复原stash | [stash文件](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/tree/main/sources/closeout/wallet-stash-files)、working-tree/wallet-stash.patch |
| 旧后端Git历史及两项未提交测试 | bundle已回下载、verify/refs/fsck通过；从该远端bundle读出9777084后应用工作区补丁，两测试文件与原工作区一致 | [Release](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/releases/tag/inventory-dev-2026-09-26)的backend-local-refs.bundle；working-tree/backend-uncommitted.patch |
| DEV前端原发布包 | 可恢复原tar.gz，SHA及48个解包文件验证通过；不等于重新构建已验证 | [Release](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/releases/tag/inventory-dev-2026-09-26)的frontend-SANDBOX-ec29d29ab39e.tar.gz |
| DEV后端镜像 | 可恢复完整manifest/config/17层，完整SHA和可读性已通过；本轮没有运行验收 | [Release](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/releases/tag/inventory-dev-2026-09-26)的backend-50ab96ed2478-registry-archive.tar与SHA256SUMS.txt |
| 钱包/前端完整Git历史、全部检查点 | **仍不能保证从归档恢复**全部祖先/分支/合并/标签、原stash对象关系、Codex检查点及任意旧删除文件；安全快照/mbox保留文件和改动，但不替代原Git对象图。Git bundle本来也不保存完整reflog | 两份完整bundle仅本地；无远端下载位置 |
| 秘密、业务数据库、完整运行环境 | **未纳入本次备份**；没有导出凭据或业务数据，不能独立恢复带账号配置和业务数据的在线系统，也没有离线重建验证 | 无本次归档下载位置；后续单独确定策略 |

本轮本地分支独有性比较采用已缓存remote refs：主钱包本地分支差集为f9d14f1、7581a75；004嵌套仓库为8aefe846、ec29d29，origin本来指向本地W。不是重新证明这些提交在所有GitHub仓库均不存在。安全快照已覆盖这些尖端/父版本和已识别工作区改动；四个独有Codex检查点及全部outputs/其他源码副本未扩展备份，不能说本地每个对象都已保全。

恢复时先下载指定提交、对照inventory/FILE-SHA256SUMS.txt及两份材料清单，再下载Release并校验SHA256SUMS.txt；只解包到新的空目录。补丁验证结果见[recovery-verification.json](https://github.com/xw564477242-cmyk/fastlink-recovery-archive/blob/main/inventory/closeout-20260927/recovery-verification.json)。这些验证不执行应用脚本、不运行数据库、不启镜像。镜像层不得展开到主机根目录。需要运行恢复时另行制定环境/凭据/数据库方案。

剩余事项与完成标准：①完整历史安全保存方案仍待决定，完成需可安全保存的明确范围、远端回下载及Git对象/refs读取通过；②秘密与数据库独立策略尚未开展；③第二独立备份本轮不执行，GitHub归档与原仓库仍依赖同一账号；④不把未测试的离线重建/业务可用性算作完成。原源码HEAD、已跟踪状态、diff及非Codex refs均与执行前一致。主钱包有两条Codex capture/checkpoint引用被替换，属于观察到的应用检查点差异；本轮未操作这些refs，不宣称全部refs完全未变。明细存于closeout-20260927/originals-preservation-check.json；本轮仅更新本总表与私有归档。

### 更新记录

- 2026-09-26：收拢此前只读盘点，建立持续维护总表；本轮两个源码专项补查后更新同一文件。

- 2026-09-26 18:29–18:32：完成两个DEV源码专项；新增后端15修改/44新增完整清单，前端嵌套Git仓库身份与包校验结果；仅更新本表。平台主映射沿用18:10–18:18快照，不宣称重新全平台刷新。

- 2026-09-26 18:39–18:47：第二Cloudflare账号14应用及数据库/存储清单、Lovable两个项目Git关联、Supabase配置隔离完成本批复核；新增备份/GitHub完整源码待处理项和第一版功能验收讨论稿。只更新本文件，原源码与构建材料保留原位。

- 2026-09-26 19:54：按最新要求重组为六章和总览；停止功能范围讨论。补齐6仓库、Supabase实际元数据/隔离、17 Worker与9个旧前端发布链、2个Railway Postgres、Lovable域名/预览定位、文件级Git状态与未执行保全方案。未创建备份或修改原资源。

- 2026-09-26 20:06：补齐六仓库全部当前分支尖端的最新提交日期、CF-A DO/Queues、两账号域名空清单和Railway三个后台精确部署时间；文档校验完成，所有保全目标仍未执行。

- 2026-09-26 21:03：按用户明确批准新建私有恢复归档，完成2357项材料、前端包和后端bundle回下载校验；镜像已上传但回下载未完成，未标已保全；两份历史bundle因旧anon JWT暂停上传，原件保留。新增6.7结果/恢复说明并更新同一总表，未修改源码或线上资源。

- 2026-09-27 00:22 北京时间：完成镜像断点下载与全量/层校验；补存770项文件并回下载验证恢复链；复核历史JWT用途，两份完整bundle继续暂停；新增6.8恢复覆盖与剩余缺口，无部署。
