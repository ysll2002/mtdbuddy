# EasyTax — 当前状态快照

> 每日 agent 每次运行后**覆盖写**这个文件。要看历史请查 `JOURNAL.md`。

**最后更新：2027-01-02（增长 agent）。agent 自 2026-12-07 起任项目负责人：作战计划见 BACKLOG 顶部，owner 待办见 OWNER_TODO.md**

## 最新（2027-01-02，增长 agent）
- **Production = main `01ad287`**（PR #321 → #323，约 09:48 UTC 上线；#324 同步回 staging）。上一版 `7418fd8`。无迁移 / env / HMRC 申报代码改动。冒烟、MCP 自检全过，0 运行时错误。
- **之后又上线**：#325 → #326（Google Analytics 不写 cookie + 隐私政策）。GA 报表从此基本没数据，看 `analytics_events`。
- **Google Ads（S-1）已批准 £140**：草稿填好，等 owner 在 Google 验证身份（O-36）。提交后要做的 6 步在 JOURNAL 01-02「Google Ads」。1-04 起每天核对花费和 `utm_campaign=exp-e-261230-05` 的注册。
- 目标：近 30 天真实注册 **21**，计划线 49 → 🔴 43%；收入 £0 → 🟡。近 7 天新访客 94（前 7 天 136），其中搜索 19（前 7 天 5）；注册 7、连 HMRC 6、申报成功 2。真实事务所 0。预算已花 £0。
- **验证码上线后还没有真实的邮箱注册**。云端日报说的「1 位真实用户卡在验证码」是 owner 自己的浏览器（19:02 那次和 `a220c31d` 是同一个 anon_id）。
- **01-01 15:32 注册的用户（`28bd3a5d`）**：录了 3 条自雇记录，15:45 和 18:18 两次回到季度页都没交，没有任何 PUT。原因不知道；stg-055（第一次点「核对并提交」没反应）可能有关。
- **stg-055 已写好，没合**：草稿 PR #322（`agent/2027-01-02-first-click`，worktree `easytax-wt-firstclick`）。要 owner 在场：手机和电脑尺寸各点一遍，再 sandbox 提交一次，1-05 前上线。
- 首页 02:12 出过 1 次 `useSession()` undefined 的服务器报错，SiteHeader 已加保护，根本原因没查到。
- 新页面：/amend-self-assessment-return、/mtd-for-childminders；/tools/mtd-client-fee-calculator 加了客户名单分组。没人看过排版。
- 等点头：P-1（1-04 前）、P-2、P-3、M-1（Childminding UK）、M-2（TechRadar Pro）、M-3（NMTF）、M-4（Accountancy Kids）、A-1（1-03 到期）。等决定：D-7。
- 1-03 要做：① 先查 Sent；② 看 `28bd3a5d` 交了没有；③ A-1 到期拿掉；④ 1-04 复盘 E-261222-04、E-261221-04；⑤ 1-05 的 cron 发 window-open 样信，1-06 发给用户；⑥ 1-08 看 `pending_signups` 里 01-01 的 2 行有没有自动删，Kelly 说 1-08 改 Software Choices 条目。

## 最新（2027-01-01 深夜，HMRC 限流自动重试，stg-054）
- **Production = main `7418fd8`**（PR #318 → #319，19:55 UTC 上线；#320 同步回 staging）。上一版 `4c82e97`（PR #315 → #316，19:34 UTC；#317 同步），再上一版 `8008482`。两版都没有迁移和 env 改动，冒烟和 MCP 自检全过。两次上线后各看了 15 分钟，都是 0 个运行时错误。
- **HMRC 每秒只收 3 个请求（整个软件合计），超了回 429。**现在分两层：① 每台服务器排队，1.2 秒内最多发 3 个，要等超过 10 秒就不发，直接提示；② 还是撞到 429，就等 1–2 秒把同一个请求再发一次，最多再发 3 次（一共 4 次）。只重发 429，其他错误和超时都不重发。个人和事务所续 HMRC 登录也走这里。
- **都不行时**，网页和 App 显示一句话（7 种语言）：「HMRC 现在很忙，这次没有成功。你的数字没有丢，等一分钟再试一次。」自雇季度页会自动移到这句话；VAT 页失败后表单和数字还在（以前会消失）。App 的改动要等下一个版本，审核中的 1.2.0 没有；production 里 App 调 HMRC 本来就关着。
- **看日志**：`hmrc_api_log` 里，429 后几秒同一个人同一个接口有 2xx，就是自动重试成功；后面没有 2xx，或者 `error_code='QUEUE_FULL'`，就是用户看到了那句话（RUNBOOK 3.3 和 `hmrc/2027-01-window/monitoring.sql` 已写）。Production 到 20:07 UTC 是 0 次 429，线上还没真正触发过。
- **没包括**：事务所「加客户 / 查授权」（`lib/agent.ts` 的 `agentApi`），还有第一次连接 HMRC 时换令牌那一步（stg-056），都不排队也不重试。排队只管一台服务器，HMRC 的额度是所有服务器共用的；429 变多时，要请 HMRC 提高额度，并把 `lib/hmrc.ts` 的 `LIMIT` 一起改大。
- **测试时发现、还没修（stg-055）**：网页的自雇季度页，填完支出后第一次点「核对并提交」可能没反应，再点一次才行；手机和电脑都有。建议 1-06 前修。
- **staging 里的测试痕迹，不是故障**：13 个 `sitetest-throttle-*` 账号；`hmrc_api_log` 在 01-01 19:11–19:57 UTC 有 613 条 429 和 71 条 `QUEUE_FULL`，几乎都是用假 HMRC 测出来的。

## 最新（2027-01-01 深夜，owner 对话：注册要验证邮箱）
- **Production = main `8008482`**（PR #312 → #313，18:46 UTC 上线；#314 同步回 staging）。上一版 `07c6f0d`。**有迁移**：production 约 18:37 UTC 已加 `20270101_confirm_email`（新表 `pending_signups`、新列 `profiles.email_verified_at`，只加不改）。要回滚只撤代码，库不用动。冒烟通过，0 运行时错误；上线前当天在 HMRC sandbox 走通（新账号 → 验证码 → 连接 → 自雇 204、房产 204，网页和 App 各一遍；老账号 204）。
- **用邮箱注册，要先输我们发的 6 位验证码，才会有账号**（owner：「所有的用户注册的时候都需要验证邮箱，否则的话无法进入系统」）。个人、事务所、App 都一样。Google 注册不用验证码，算已验证。验证码 60 分钟有效，错 5 次作废，60 秒后能重发；没完成的注册 7 天后自动删。
- **老账号没有被要求补验证**：56 个密码账号 `email_verified_at` 是空的，照常登录。owner 当天定：**先不要**让 TA 们补验证（D-8）。
- **stg-052 的漏洞已补**：老账号第一次用 Google 登录时，旧密码删掉、之前的登录全部失效；用过重置密码链接，之前的登录也失效。
- **发信额度（新的瓶颈）**：Resend 是**免费版**，每天 100 封（UTC 0 点重置）、每月 3,000 封。超了不排队：当天用邮箱注册会停，Google 注册不受影响。每个邮箱注册用 2 封（验证码 + 欢迎信）。用量看 `signup_code_sent` 的 `emails_used_today`，01-01 18:46 是 3 封。规则见 RUNBOOK 第 6 节，升级见 BUDGET 的 S-2。
- **统计时排除（01-01，UTC）**：① 18:46 的 1 次 `signup_code_sent` 和 1 次 `register_failed`（wrong_code）是我们用 hello@ 测的；② 19:02–19:06 的 2 次 `signup_code_sent` 和 1 个新账号（`a220c31d`）是 owner 自己测的；③ 19:16–19:18 的 18 次 `register_failed`（email_exists）是 Google 自动检查 App 时打的，不是用户。`pending_signups` 里剩的 2 行会自动删。
- **验证码注册在线上走通了一次**（owner 自己）：19:05:56 发码 → 19:06:06 建好账号 → 19:06:07 欢迎信。
- ✅ **App 1.2.0（versionCode 3）01-01 20:40 UTC 通过 Google 审核**，已对封闭测试名单上的 1 个人开放，不对外公开。19:11 UTC 第一次提交，20:31 UTC 换登录账号后重新送审，9 分钟后通过。**通过时 Google 不发邮件**（12-16 和这次都没有），只在 Play Console 的通知里说「App update published」。旧版 App 注册时会看到一句提示，让 TA 去网站输验证码。
- **Google 审核的登录账号已换（01-01 20:31 UTC）**：Play「Sign in details」里原来填的是 owner 的事务所测试号（`f61eca1b`），App 只让个人号登录，19:15–19:20 UTC 自动检查试了 24 次登录、18 次注册，一次都没进去。owner 当晚换成自己的个人测试号（`a220c31d`，没连 HMRC），并重新送审。第二次检查 Google 没有登录（20:25–20:42 UTC 日志里 0 次），但密码已确认是对的：owner 21:12 UTC 用同一个密码在网站登录成功。以后这个号的活动都是审核员或 Google 的机器在测，不算用户；收到它的「删除账号」请求也别真删。
- M-2（Ben Accounting）、M-3（HJI）、M-4（Tutors' Association）、M-5（Accountancy Age）owner 01-01 10:58 UTC 都已发（Sent 已核对，到 18:50 UTC 没有回信），加进每天查回信的名单。
- **1-02 要做**：① 看早上的 cron 里 `old-signups` 这一步有没有成功；② 看 `signup_code_sent` 比 `register_completed` 多几个（先减掉上面「统计时排除」那几次），有没有人卡在验证码；③ 查 GA 里 176 次「直接访问」是什么，写进日报；④ 看有没有真实用户用 Google 登录成功（`register_completed` 的 `method=google`，或没有密码的账号在上线后打开过 dashboard），上线前只用替身测过。

## 最新（2027-01-01 晚，owner 对话：全站测试）
- **Production = main `07c6f0d`**（PR #309 → #310：旧文章里过时的税务说法；#311 同步）。上一版 `d9aa124`（PR #306 → #307：全站测试查出的问题；#308 同步）。再上一版 `be1b4c3`（PR #303 → #304：「从哪里知道我们的」；#305 同步）。三次都没有迁移和 env 改动。冒烟通过，207 个公开页面 0 问题，MCP 21 项全过，0 运行时错误。
- **全站测试结果**：公开页、注册登录、记录、季度申报（sandbox）、年终（sandbox）、事务所、7 种语言都测过。查出 20 多个问题，都已修好、复测、上线，清单在 JOURNAL。已知受影响的真实用户只有 12-31 那位房东（年终保存被拒 4 次，后来存成功）。
- **这次测不了**：新用户第一次登录 HMRC、Google 登录、事务所邀请客户和 HMRC 代理登录、VAT（没有 VAT 授权）。
- **自雇年终免税额 / 补贴现在有普通表单**（stg-028 完成；HMRC 12-09 批过，开关早已打开），旧「年度调整」页已删，打开会跳到年终页。
- **「从哪里知道我们的」**：注册后问一次，可以跳过。答案看 `/api/admin/daily-metrics` 的 `attribution.heard_from_all_time`。隐私政策 2.7 加了半句。
- stg-052（注册不验证邮箱）当晚已由 owner 决定并上线，见上一节。

## 最新（2027-01-01，增长 agent）
- 当时的 Production = main `5e71d6d`（PR #301 发布 #300：房产先存数字 + 提前提交；#302 同步；无迁移 / env 改动）。上一版 `f3d25f8`（PR #298 发布 #297；#299 同步回 staging；无迁移 / env / HMRC 申报代码改动）。冒烟、MCP 自检 21 项全过，0 运行时错误。上一版 `f209d9e`。
- 目标：近 30 天真实注册 **20**，计划线 46 → 🔴 43%；收入 £0 → 🟡。近 7 天新访客 84（前 7 天 147）、注册 6、连 HMRC 5、申报成功 2。真实事务所 0。预算已花 £0。12-31 注册 3 人，是最多的一天。
- **房东卡住（P1）已修上线**：12-31 第一位只有房产的用户转了约 45 分钟没录数字，在年终工作区往 HMRC 写了 2026-27 年度数据。01-01 owner 点名做：房产季度页能先存数字、能提前提交，看板也给入口（stg-049，sandbox 测通）。**真实 HMRC 还没收过提前提交的房产更新**，第一笔要盯。年终工作区的提醒和错误码还没做（stg-050）。给 TA 的信 owner 01-01 10:57 UTC 已发（Sent 已核对）；每天查回信，查 TA 有没有录数字、有没有提交，不催。
- **「HMRC 已收下」确认邮件已对用户打开**（`FILED_RECEIPT_LIVE=true`），1-01 09:04 发出 2 封，0 失败。每天查 `email_sends` 里 `filed-receipt:` 的行。
- **HMRC 12 月开发者简报（第 10 期）**：12 月底给没有会计的人寄信，2–3 月寄给所有 2027-04 加入的人；2027-04 加入的人 2027/28 季度更新迟交不扣分；面向客户不再用「final declaration」，改「tax return」（stg-051）；Supplementary Information API 1.0 计划 2027-03 上 production，属于 2026/27 报税表的最低功能要求；Losses V7 从 2026/27 起必须用；ITSA Status 接口 12-15 恢复 `CLIENT_NOT_MTD_ENROLLED`（我们没用这个错误码）。下一期 1-29。
- 第一次有人从外联信进来：ICPA 那封，1 人看了 /for-accountants/demo，没回信。
- 等点头：P-1（X，1-04 前）、P-2（X）、A-1、S-1（£140）。M-2 到 M-5 当天 10:58 UTC 已发。等决定：D-7（条款第 8 节）。
- 1-02 要做：① 看确认邮件有没有带来退订或 friend 访问；② 发信前先查 Sent；③ 1-04 复盘 E-261222-04、E-261221-04；④ 1-05 的 cron 发 window-open 样信，1-06 发给用户；⑤ 1-06 看首页 home_window_open 出现没有。

## 最新（2026-12-31，增长 agent）
- **Production = main `f209d9e`**（PR #295 发布 #294：用户评价；#296 同步）。冒烟通过。上一版 `08551bd`（#292：Claude 目录链接）。再上一版 `d143cb3`（PR #289 发布 #288；#290 同步回 staging；无迁移 / env / HMRC 申报代码改动）。冒烟 13 项和 MCP 自检 21 项全过，上线后几分钟内 0 个运行时错误。
- **第二笔真实申报成功**：12-31 04:29，期末前 5 天，HMRC 204，该期 Fulfilled。新用户，04:11 注册，走的是首页按钮 → 连 HMRC → 概览页「先存数字」按钮。提前 7 到 9 天仍没人试过。
- 目标：近 30 天真实注册 **18**，计划线 43 → 🔴 42%；收入 £0 → 🟡。近 7 天新访客 79（直接 69、Bing 5、DuckDuckGo 2、Google 2、Yahoo 1；前 7 天 158）、注册 5、连 HMRC 4、申报成功 2。真实事务所 0。预算已花 £0。
- **Claude 目录 12-31 已公开**（https://claude.ai/directory/mtd-buddy，后台显示 Published，图标还是旧的 E）。/ai-assistants 和 llms.txt 加链接：PR #291 → #292。OpenAI 还在审。
- **第一位申报用户的评价**放上首页和定价页（PR #294，只写名字）。TA 回信要改或撤，立刻照办。
- **「HMRC 已收下」确认邮件（E-261231-01）**：代码已上线，`lib/filed-receipt-email.ts` 里 `FILED_RECEIPT_LIVE=false`，不会发给用户。1-01 的 cron 会发一封样信到 hello@。
- M-3（驾校杂志）、M-4（记账员播客）、M-5（PHTM）12-30 10:36 UTC 已发，加进每天查回信的名单。
- **M-1 到 M-6 owner 12-31 09:32 UTC 都已发**，加进每天查回信的名单（IPSE、Folksy、ICPA、Accotax、第一位申报用户、12-30 收到 403 的用户）。ICPA 回了要安排 owner 讲 30 分钟。还等点头：P-1（X，1-04 前）、P-3（X，1-01 到期）、A-1（MCP Registry）、S-1（Google Ads £140，owner 还要开户）。
- 1-01 要做：① 在 Gmail 看 `[Test] HMRC has your update` 的渲染，没问题就把 `FILED_RECEIPT_LIVE` 改成 true；② 看条款邮件有没有用户回信；③ 12-30 收到 403 的新用户有没有恢复；④ 1-05 的 cron 会发 window-open 样信，1-06 发给用户。
- 分析日报更正：每次加载的 404 是查房产日期，不是第二个生意没有日期。stg-045 的漏报风险仍在。/mcp 12-31 07:57 有 1 次 300 秒超时，只有 1 次，先观察。

## 最新（2026-12-30，增长 agent）
- **MCP 上架**：OpenAI 和 Claude 目录 12-31 都已提交，都是 In review，都没公开；两边存的都是新的工具说明。OpenAI 撤回重交过一次（之前预计 2027-01-17，重交后没看到新日期）。通过后都要按 Publish（O-31）。
- **Production = main `65a7fb1`**（PR #286：条款通知邮件的发送接口 `/api/admin/terms-notice`；#287 同步）。冒烟通过。上一版 `c7207c8`（PR #283：一个 MCP 工具的说明改成只描述功能，加 /favicon.ico；#284 同步）。冒烟和 21 项 MCP 检查通过。上一版 `df332ca`（PR #280：只加了 MCP 演示视频 mtdbuddy.com/mcp-demo.mp4，12-30 23:52 UTC 合并，GitHub Actions 故障拖了两个多小时；#281 同步）。冒烟通过，视频 200。上一版 `1b9f74d`（PR #277：用浏览器打开 /mcp 会跳到 /ai-assistants；#278 同步）。冒烟通过。上一版 `fb708c9`（PR #274：MCP server、条款责任说明、迟付罚款更正；#275 同步；无迁移 / env / HMRC 申报代码改动）。冒烟通过，0 运行时错误。下面写的 `8ddff6b` 是上一版。
- **MCP server 已上线但没上架**：等 owner 做 O-31。收到 OpenAI 的域名验证 token 后，设 Vercel production env `OPENAI_APPS_CHALLENGE` 并重新部署（路由已有，没设时返回 404）。改工具后跑 `node scripts/check-mcp.mjs https://mtdbuddy.com/mcp`。
- **条款更新邮件已发**（12-31 08:53 UTC，73 位 12-30 12:42 UTC 前注册的用户，0 失败；5 个测试账号没发）。新条款第 5、11 节 **2027-01-14** 起对老用户生效。
- **第一笔真实申报成功**：12-30 06:36，12-26 被拒的同一位用户，期末前 6 天提交，HMRC 204，该期 Fulfilled。`sa_filings` 第一次有 1 行。第 7 到 9 天提交行不行还没人试过。⚠️ 12-26 被拒的两次发给了**另一个生意**（HMRC 没给它申报期），12-30 成功的是有申报期的那个，所以「第 10 天被拒」不一定是天数的原因。M-4、P-1 草稿用了这个说法，发之前要改。
- **Production = main `8ddff6b`**（PR #271 发布 #270：年终「资本利得」表单；#272 同步回 staging；无迁移 / env 改动；冒烟通过）。**用户还不能用**：production 权限开关挡着，等 HMRC 加 Individuals Capital Gains Income 3.0。9 个接口 sandbox 全 2xx（证据 `hmrc/2026-12-capital-gains/`）。批准后：① `HMRC_PRODUCTION_EOY_APIS` 加 `individuals-capital-gains-income-api`；② 当天改 /mtd-capital-gains、pricing、llms.txt 的旧说法；③ 告诉问过的那位用户。2026-27 的格式 HMRC 标着 Test Only，要 HMRC 在 production 开放后才能报。
- 之前：main `14ccada`（PR #268 发布 #267；#269 同步回 staging；无迁移 / env / HMRC 申报代码改动）。冒烟通过，0 运行时错误。
- 目标：近 30 天真实注册 **16**，计划线 40 → 🔴 40%；收入 £0 → 🟡。近 7 天新访客 83（直接 75、Bing 4、Google 3、Yahoo 1；前 7 天 136）、注册 3、连 HMRC 2、申报成功 1。真实事务所 0。预算已花 £0。
- **HMRC（ULJ714，12-30）**：production 已加 **Individual Calculations 9.0**，stg-031 可以做了（2-08 后，3-20 前上线）。CIS 3.0 和 Partner Income 1.0 HMRC 查不到测试记录；12-30 09:24–09:26 UTC 已重测，8 个接口全 2xx（证据 `hmrc/2026-12-cis-partner/`）。带新证据的回信 owner 已于 12-30 09:28 UTC 发出，每天查回信。
- **多个生意的缺口（stg-045）**：HMRC 列出的生意不一定都有更新日期；记录分到没有日期的生意，不会发送也没有提示。那位用户的 2 条费用合计为 0，这次数字没错。要 owner 在场预览 + sandbox 测，所以排队。
- 新页面 /mtd-capital-gains 写明我们不能报资本利得：HMRC 批准前保持不变。
- **M-6（HMRC 申请资本利得 3.0）12-30 10:29 UTC、M-1（第一位成功用户）10:30 UTC 由 owner 发出**（Sent 已核对），每天查两封回信。
- 等点头：M-3（Intelligent Instructor）、M-4（Bookkeepers' Podcast）、M-5（PHTM）、P-1（X 提前提交）、P-2（Property118）、P-3（X 两个生意）、S-1（Google Ads £140）、A-1（AlternativeTo）。P-2 和 A-1 12-31 到期。
- 每天查回信：Professional Builder（休到 1-04）、ByteStart、3 家会中文的事务所、startups.co.uk、ICB、IAB、LandlordZONE、SDST ZDU134（App）、Apple 103042429853（01-02 已回信）。
- 12-31 要做：① 看有没有第 7 天之后的新申报；② P-1（X）只在 1-04 前有用；③ window-early 点击还是 0，1-06 的邮件把主链接直接指到录入页；④ 1-05 前在 staging 发一封 window-open 样信看渲染。

## 最新（2026-12-29，增长 agent）
- **Production = main `4358f70`**（PR #262 发布 #261：HMRC 连接失效时提示重新连接；#263 同步回 staging；无迁移 / env 改动）。
- 之前：main `2ccf3d7`（PR #259 发布 #258；#260 同步回 staging；无迁移 / env / HMRC 代码改动）。冒烟通过，0 运行时错误。
- 目标：近 30 天真实注册 **17**，计划线 37 → 🔴 46%；收入 £0 → 🟡。近 7 天新访客 98（直接 92、Google 3、Bing 3；前 7 天 124）、注册 5、连 HMRC 4、申报成功 0。真实事务所 0。预算已花 £0。
- **退订误触已修**：以前一打开 /unsubscribe 就退订，邮件安全扫描器 12-28 发信 22 秒后很可能误退订了 1 位真实用户。现在要点按钮；邮箱自带的一键退订（POST）不变。那位用户的状态没有改，全站唯一 opt_out=true 的就是 TA。
- **提前提交仍没有证实**：12-28 发信后到 12-29 10:20，没有真实用户点邮件或提交。
- **12-24 到 12-28 的 21 个新页面真人访客一共 0**：12-30 起新页面每天最多 1 个；1-04 前后重提 £140 Google Ads。
- 新页面：/mtd-spreadsheet-checker、/mtd-more-than-one-business、/correct-mtd-quarterly-update。没人看过排版。
- 每天查回信：Professional Builder（对方休假到 1-04）、ByteStart、3 家会中文的事务所（JG Tax 休到 1-03；Kaizen 有一封退信，来自 TA 们内部的转发地址）、startups.co.uk、ICB、IAB、LandlordZONE。
- 12-30 要做：① 查 `hmrc_api_log` 的 PUT；② 查 window-early 点击，12-31 还是 0 就把邮件主链接改到录入页或表格模板；③ P-1 到期拿掉。

## 最新（2026-12-29，owner 对话 · App）
- **App 1.1.0 已跟上网站**：PR #264，**production = main `88f1753`**（PR #265，owner 点头后发布；#266 同步回 staging；无迁移 / env / 申报代码改动）。冒烟通过，1 小时内 0 运行时错误。安卓第 2 版 `builds/android/mtdbuddy-1.1.0-2.aab` 等 owner 上传到封闭测试。
- Play 封闭测试 12-16 已过审。iOS 卡在 Apple 公司账号（A-2）。两个 App 在 production 都还不能申报：`MOBILE_HMRC_ENABLED` 未设，等 SDST（ZDU134，12-01 起无回复）。

## 最新（2026-12-29，owner 对话）
- **Production = main `f191435`**（PR #256 发布 #255：多个自雇生意分开记录、分开申报；#257 同步回 staging；production 已跑迁移 `20261228_records_per_business`；无 env 改动）。冒烟通过，0 运行时错误。
- 年终步骤遇到多个自雇生意仍会停下（stg-043，2027-04 前做）。production 仍是 0 笔申报。

## 最新（2026-12-28，增长 agent）
- **Production = main `08dd6d6`**（PR #249 发布 #248；#250 同步回 staging；无迁移 / env / HMRC 代码改动）。冒烟通过，0 运行时错误。
- 目标：近 30 天真实注册 **17**，计划线 35 → 🔴 49%；收入 £0 → 🟡。近 7 天访客 110、新访客 108（直接 101、搜索 6）、注册 8、连 HMRC 7、申报成功 0。真实事务所 0。预算已花 £0。
- **`window-early` 邮件 12-28 09:04 UTC 发出**：email_sends 31 行（真实用户 25），0 失败，0 退订。这是产品第一次真实群发。Vercel 的 08:30 cron 实际在 09:04 左右跑。
- **提前提交仍没有证实**：12-27 改日期后到 12-28 09:14 没有真实用户再提交。12-28 09:10 的一次 403 是 owner 自己的号。
- **房产季度页没有 CSV 上传，只能手填**。房东页之前写着可以上传，已改正；给房产加上传是 stg-039。提交失败即时提醒是 stg-040（要 sandbox 测）。
- 新页面：/self-employed-spreadsheet-template、/mtd-jointly-owned-property、/mtd-employed-and-self-employed、/for-accountants/authorise-mtd-clients，另加 404 页。都没人看过排版。12-24 以来的新页面真人访客还是 0。
- **M-2、M-3 已于 12-28 09:06 UTC 发出**（Sent 已核对），每天查有没有回信、有没有再提交。
- M-4（ByteStart）12-28 下午已发，每天查回信；对方答应后两天内交稿。M-1（Professional Builder）同日下午已发，同样每天查回信。等点头：P-1、P-2（Property118）、A-1（AlternativeTo）。
- 12-29 要做：① 先查 `hmrc_api_log` 的 PUT，成功或被拒都要记下是期末前第几天；又被拒就把开放日再往后移或关掉；② 按 utm_campaign=window-early、window-early-saved 看邮件带回几人、新存数字几人、退订几个（退订 >2% 就停）。
- HMRC：没有新来信。production 的 Calculations 9.0 和 CIS 3.0 仍在等（ULJ714）。

## 最新（2026-12-27，增长 agent）
- **Production = main `a00ae4a`**（PR #246 发布 #245；#247 同步回 staging；无迁移 / env 改动）。冒烟通过，0 运行时错误。
- **第一次真实报税被拒**：12-26 23:47，1 位用户提交 2 次，HMRC 都回 `RULE_EARLY_DATA_SUBMISSION_NOT_ACCEPTED`。那天正好是期末（1-05）前第 10 天。`lib/period.ts` 改成期末前 9 天（12-27）开放；再被拒时返回 `EARLY_NOT_ACCEPTED_YET`，页面用 7 种语言说明。**HMRC 第 9 天收不收是推断，没有证实**。sandbox 不检查真实天数。
- 12-28 08:30 UTC 的邮件照发（约 26 人），文案改成「可以试着提交」。没有再发样信，只核对了渲染出的文字。
- 目标：近 30 天真实注册 **17**，计划线 32 → 🔴 53%；收入 £0 → 🟡。近 7 天访客 125、注册 8、连 HMRC 7、申报成功 0。真实事务所 0。预算已花 £0。
- 12-24 至 12-26 新做的 14 个页面，真人访客都是 0。今天又加 3 页：/tax-return-january-2027-and-mtd、/hmrc-mtd-error-messages、/mtd-april-2027。都没人看过排版。
- M-2、M-3 已于 12-28 09:07 UTC 发出（owner 批准）。等点头：M-1（Professional Builder）、M-4（ByteStart）、P-1（X 更正）。
- 12-28 要做：① 先查 `hmrc_api_log` 有没有自雇 PUT，成功还是又被拒；又被拒就把开放日再往后移或关掉提前提交；② 看 08:30 邮件发了几封、退订几个；③ 核对 12-26 和 12-28 的 X、小红书定时帖；④ 复盘 E-261218-Q1、E-261221-01、E-261221-02。
- HMRC：没有新来信。production 的 Calculations 9.0 和 CIS 3.0 仍在等（ULJ714）。

## 最新（2026-12-26，增长 agent）
- **Production = main `064ce7f`**（21:50 PR #243 发布 #242：修复只有房产的房东看不到任务，HMRC sandbox 测过；早上 #239 发布 #238。无迁移 / env 改动）。冒烟通过，0 运行时错误。
- 目标：近 30 天真实注册 **17**（晚上更新，原始 18 减 1 个测试号），计划线 30 → 🔴 57%；收入 £0（计划线 £0）→ 🟡。近 7 天访客 141、注册 6、连 HMRC 6、申报 0。真实事务所 0。预算已花 £0。
- 新页面：/how-to-sign-up-for-making-tax-digital、/mtd-exemption-checker、/mtd-for-cis-subcontractors、/working-from-home-calculator、/mtd-software-for-bookkeepers、/pl/making-tax-digital、/embed/mileage。都没人看过排版。
- llms.txt 之前一直写「不能报税」，已改。以后上新功能时也要查 `app/llms.txt/route.ts` 和 `lib/llms.ts`。
- VAT 表格导入（stg-038）：草稿 PR #240，未合并。缺 sandbox 实测（测试账号没有 VAT 号）和浏览器预览 → O-26。worktree `easytax-wt-vatcsv`。
- 等点头：M-1（Professional Builder 投稿）、M-2（写给看到报错的新用户），都在 Gmail 草稿。
- 两封样信 12-26 晚上已看过，没问题，12-28 08:30 UTC 照常发用户。
- 12-27 要做：看 12-26 18:29 注册的用户有没有回来、房产查询是 200 还是 404；核对 X 12-26 10:00、小红书 11:00 有没有发出。12-28 复盘 E-261218-Q1、E-261221-01、E-261221-02。
- HMRC：没有新来信。production 的 Calculations 9.0 和 CIS 3.0 仍在等（ULJ714）。

## 最新（2026-12-25，增长 agent）
- **Production = main `bc447a4`**（PR #236 发布 #235 邮件分文案 + 工具统计；之前 #233 发布 #232；#237 同步回 staging；无迁移 / env / HMRC 申报代码改动）。冒烟通过，0 运行时错误。
- 目标：近 30 天真实注册 **15**，计划线 28 → 🔴 54%；收入 £0（计划线 £0）→ 🟡。近 7 天访客 149、注册 8、连 HMRC 7、申报 0。真实事务所 0。预算已花 £0。
- 新页面：/mileage-allowance-calculator、/mtd-for-drivers、/es/making-tax-digital、/tools/mtd-client-fee-calculator、/for-accountants/demo。
- **里程费率 2026-04-06 起是 55p（原 45p，10,000 英里内）**，费率在 `lib/mileage.ts`。11 篇旧文章显示更正提示。
- **VAT 申报页是手填 9 个格子，不读记录**。HMRC VAT Notice 700/22 第 3.2.1 节：账在别的软件里时，手抄或复制粘贴不算数字链接。下一个要做的：从 CSV 导入 VAT 数字（stg-038），sandbox 测通再上。在那之前不推广 VAT，O-21 暂停。
- 12-25 owner「全部批准」：X 里程费帖子已定时 12-28 10:00（英国时间）；小红书笔记 7 已定时 12-28 11:00（英国时间），审核中；LandlordZONE 表单 12-25 已由 owner 提交（看到成功提示），等回信（到 lin@）。
- 12-26 08:30 UTC 两封样信（通用版、已录数字版）发到 hello@，12-27 必须都看；12-28 发用户。12-26 X 10:00、小红书 11:00 定时发，12-27 核对。
- HMRC：没有新来信。12-25 **sandbox 已订阅 Individual Calculations 9.0**（8.0 保留），stg-031 可以在 sandbox 开始测；production 的 9.0 还在等 HMRC（ULJ714）。

## 最新（2026-12-24，增长 agent）
- **Production = main `6de3b08`**（PR #231 发布 #229、#230 收款修正；之前 PR #227 发布 #225、#226）。production 已跑迁移 `20261224_billing`（加两张表）；无 env 改动。冒烟通过，0 运行时错误。
- 目标：近 30 天真实注册 **16**，计划线 26 → 🔴 62%；收入 £0（计划线 £0）→ 🟡。近 7 天访客 148、真实注册 8、连 HMRC 7、申报 0。预算已花 £0。
- **真实事务所账号是 0**：11-28 那个「真实」代理号是 owner 的测试号，之前的记录有误。以后统计排除 owner 自己的号和测试号，和分析日报同一口径（规则在本地 memory）。
- **12-28 邮件**：之前没接进每日任务，已修。12-26 08:30 UTC 样信发到 hello@ → 12-27 必须看过渲染；12-28 发给已连 HMRC 的个人用户。1-05 同样先发样信，1-06 发用户。
- **收款**：代码在 production 但关着（没有 `STRIPE_SECRET_KEY`）。staging 已用测试卡走通付款、账单管理、取消。只差正式账户和密钥（O-16，步骤在 OWNER_TODO「打开收款」）。**12-25 收款已在 production 打开**：同一 commit 重新部署（`dpl_F3qsaM2wzoHAisYZdbi4NPyQh3uJ`）让密钥生效；webhook 对错误签名回 400（之前 503）；正式账户 Stripe Tax active。没测：真实付款和真实 webhook（现在没有真实事务所）。
- 新页面：/send-mtd-update-early、/zh/making-tax-digital、/tools/mtd-client-letter。
- **GOV.UK 的 VAT 软件名单里没有我们**（O-21）。
- HMRC：没有新来信。等 Calculations 9.0 + CIS 3.0（ULJ714）、GHG263。12-23 没有增长 agent 的运行记录。

## 最新（2026-12-22，owner 对话：HMRC 批准 Pensions Income 2.0）
- HMRC（ULJ714，Gillian Tait）确认 **Individuals Pensions Income 2.0** 已加到 production 应用。12-10 申请的 7 个非必选 API 全部到齐。
- **「国外养老金」表单已在 production 开放**：`HMRC_PRODUCTION_EOY_APIS` 加 `individuals-pensions-income-api`（现 18 个 key），同一 commit main `c85e86f` 全新构建（`dpl_DszN5cRLvWVMC4SmPJUnCxMJSwew`；没用 redeploy，怕沿用旧变量）。上线前 sandbox 复测 GET 200 / PUT 200（be735b71-259e-4a1c-a61f-4cf6020a3b34）/ DELETE 204。冒烟通过，0 运行时错误。**还没有人在 production 登录用过这个表单**。
- Software Choices：Private pension income 2027-01-08 下午更新为 Ready now（HMRC Kelly，owner 12-22 已确认）。
- **Agent Authorisation 3.0**（HMRC 12-22 通知，sandbox + production 都有）：我们用 2.0，不受影响，HMRC 没给退役日期。production 现在 2 个代理连接、0 个代理客户。迁移 = stg-037，2-08 后做。
- **选题规则改了（owner 12-22）**：每天 10 个 idea = 拉新 ≥5、收入 ≥3、站内 ≤2，修 bug 不算；日报加「昨天从外面带来的新访客」。12-23 起执行。
- production 仍挡着：CIS Deductions 3.0（12-22 17:47 UTC 已和 Calculations 9.0 一起申请，等 HMRC 回复）、Partner Income 1.0（HMRC 未发布）。

## 最新（2026-12-22，增长 agent）
- **Production = main `84bf2e6`**（PR #223 发布 #222；#224 同步回 staging；production 已跑迁移 `20261214_early_quarterly_submission`；无 env 改动）。冒烟通过，无运行时错误。
- 新功能：自雇季度更新（个人 + 代理）可在期末前 10 天内提交（截至 1-05 的那期从 12-26 起），要勾「不会再有新收支」。sandbox 3 次 PUT 204，证据 `hmrc/2026-12-early-submission/`。房产还没做。**未确认**：提前交后 HMRC 是否把义务标成 Fulfilled（SDST 工单 2026-GHG263 在问）。
- 全站文案改正：申报已开放、支持 UK 房产和年终。新页 /for-accountants。代理价格公开：前 5 个客户免费，之后 £3/客户/月 + VAT；还没开始收费，开始前至少提前 30 天通知。
- HMRC 12-22 批了 production **Individuals Pensions Income 2.0**。`HMRC_PRODUCTION_EOY_APIS` 还没加 `individuals-pensions-income-api`，要在 1-08（GOV.UK 列表改成 Ready now）前打开。
- 目标：近 30 天真实注册 **16**（原始 19 − 3），计划线 23 → 🟡；收入 £0 → 🟡。近 7 天访客 130、注册 5、申报 0。预算已花 £0。代理账号 1 个真实，客户 0。

## 最新（2026-12-21 晚，owner 对话）
- **Production = main `c85e86f`**（PR #220 发布 #219：年终第 3 步 CIS 扣税 + 合伙收入；#221 同步回 staging；无迁移 / env）。冒烟：/、/login、/register、/privacy、/pricing 200，/dashboard、年终页 307，/api/hmrc/eoy 401；30 分钟内 0 运行时错误。两个 API 在 production 被 `HMRC_PRODUCTION_EOY_APIS` 挡着（用户看到「HMRC 还没开通」）。CIS 3.0 订阅申请在 O-17 草稿里；Partner Income 1.0 HMRC 还没在 production 发布。

## 最新（2026-12-21，HMRC API 变更通知）
- HMRC 12-15 通知（John Morris）：production 上线一批 API 改动，sandbox 也有一批；退役 Capital Gains v2、Reliefs v2，**Individual Calculations v8 进入 deprecated**。
- 对照代码（main `f259194`）：**现在没有东西会坏**。Reliefs 早已用 v3（10 月修过），不用 Capital Gains / Other Income，BSAS 被删的 `residentialFinancialCostAmount` 我们没用；Property v6、SE v5、BSAS v7、SA Accounts v4、Tax Liability v1 的改动都是新增字段。
- **要做的**：`lib/hmrc.ts` 的 triggerCalculation / getCalculation / submitFinalDeclaration 和 `lib/hmrc-eoy/catalog.json` 的 individual-calculations-api 都是 **v8.0**，要换 v9.0（stg-031）。HMRC 代码，按 HIGH 处理：先拿到 9.0 权限（O-17），2-08 冻结期之后做，sandbox 测通，**2027-03-20 前上 production**（4-06 最终申报开放）。
- O-14（问 Pensions Income 2.0）owner 12-18 已发，等 HMRC。

## 最新（2026-12-21，增长 agent）
- **Production = main `b37a2aa`**（PR #217 发布 #192 手机首屏 CTA、#193 提醒邮件修复 + 1-06 window-open 邮件、#194 季度没结束也能先存数字、#216 定价页更新 + 会计所一节 + HMRC 连接说明；#218 同步回 staging；无迁移 / env）。冒烟通过，上线后没有新的运行时错误。
- 目标：近 30 天真实注册 **14**（原始 19，减去 5 个测试 / 自有号），计划线 21 → 🔴；收入 £0 → 🟡（1-08 要能收钱，卡在 O-16 Stripe）。近 7 天访客 159，注册 3，真实申报 0。预算已花 £0。
- 等点头：P-1 Reddit、P-2 X、A-1 + S-1 Google Ads £140（草稿在 `marketing/`）。
- 分析日报（07:55 云端任务）12-19 起没再收到。

## 最新（2026-12-18，增长 agent）
- **agent 改成增长 agent（RUNBOOK v3）**：目标到 2027-03-18 近 30 天新注册 10,000（起点 17）、近 30 天收入 £10,000（起点 £0，没有收款功能）。台账 `EXPERIMENTS.md`、预算 `BUDGET.md`（£5,000，已花 £0）、日报 `reports/`。12-18 状态：用户 🟢（17 = 计划线 17），收入 🟢（计划线 £0；01-08 要能收钱，靠 O-16 Stripe）。
- 定时任务 12-13 起每天卡在工具批准、没跑完（O-15）。

## 最新（2026-12-18）
- **Production = main `f259194`**（2026-12-18 owner「Release now」：PR #214 发布 #213 设置页——邮件提醒开关能用了，去掉两步登录/使用数据；#215 同步回 staging，无内容差异；无迁移/env）。冒烟：/、/login、/register、/privacy 200，/dashboard/settings 307，/api/profile/reminders 401；15 分钟内 0 运行时错误。

## 最新（2026-12-17）
- **Production = main `ea495a0`**（2026-12-17 owner「Release now」：PR #211 发布 #210 报税成功后「推荐给朋友」卡片；#212 同步回 staging，无内容差异；无迁移、无 env 改动）。冒烟：/、/login、/register、/privacy 200，dashboard 307，/api/hmrc/eoy 401；15 分钟内 0 运行时错误。
- 12-17 owner 否决为免费个人用户买广告：M5 / stg-019 取消、O-3 删除。个人端只走零成本渠道。
- 12-17 Paul（Software Choices）回信已发（O-12 关闭）。

## 最新（2026-12-13）
- **原生 App 重做：[PR #199](https://github.com/ysll2002/mtdbuddy/pull/199)**（**已合 staging `684c003`**，staging 部署成功）。App 改成和网站个人端同一套流程：首页是任务列表（/api/hmrc/tasks，含年中加入说明框）、季度申报、UK 房产申报（PR #198）、CSV 导入。没有 Records 页（PR #183），7 种语言，商店文案和隐私答卷在 `mobile/store/`。
  - HMRC sandbox 实测（本地 server + staging 库 + iOS 模拟器）：自雇累计 PUT 204，房产累计 PUT 204，都存了调整记录。手机 FPH 验证只剩 `gov-client-public-port` 报错（SDST 2026-ZDU134 在问）。
  - 安卓：12-13 本机装了 JDK17 + SDK + 模拟器（AVD mtdbuddy_pixel），模拟器里季度申报 sandbox PUT 204。PR #200（上传密钥签名插件 + 安卓字体）已合 staging `6c27786`。签名好的 AAB/APK 在 `~/Documents/EasyTax/builds/android/`（versionCode 1）。上传密钥在 `~/.mtdbuddy-keys/`（SHA-256 3508…b504），不进 git。
  - Play Console 组织账号已开（ID 7666539976805503700），网站 / trader 已验证，身份审核中；Apple 组织账号 owner 在注册。
  - production：App 调 HMRC 仍关着（`MOBILE_HMRC_ENABLED` 未设）。上架步骤见 OWNER_TODO「App 上架清单」A-1…A-12。

## 最新（2026-12-10）
- **Production = main `41075de` = staging（2026-12-16 owner「Release now」，PR #208 发布 #207，#209 同步回 staging；无迁移）**：年终第 3 步的利息、分红、养老金供款、慈善、Marriage Allowance、Class 2、Student Loan 表单已对用户开放。`HMRC_PRODUCTION_EOY_APIS` 新加 4 个 key：individuals-savings-income-api、individuals-dividends-income-api、individuals-reliefs-api、individuals-disclosures-api。仍不含 pensions-income。冒烟通过；**还没有人在 production 登录保存过这些表单**。
- **Production = main `75bed79` = staging（2026-12-16 owner「现在上线」，PR #205 发布 #198–#204，#206 同步回 staging；无迁移）**：房东 UK property 季度申报 + 年终申报**已对用户开放**。Vercel production `HMRC_PRODUCTION_EOY_APIS` = self-assessment-accounts-api, year-end, property-business-api, self-assessment-bsas-api, self-assessment-biss-api, individual-losses-api, individuals-tax-liability-adjustments-api, individuals-employments-income-api, individuals-state-benefits-api, individuals-charges-api, individuals-expenses-api, self-employment-business-api, business-details-api（**不含** individuals-pensions-income-api，HMRC 未加 → 「国外养老金」表单在 production 会被拒）。冒烟：公开页 200、dashboard 跳登录、API 未登录 401、30 分钟无运行时错误；**登录后的年终/房产页面还没人在 production 实际走过**。App 端 HMRC 仍关（MOBILE_HMRC_ENABLED，等 SDST）。
- **Production = main `84b1fd4` = staging（内容一致）**：12-10 #196 发布 #195（超过一个季度的任务卡改叫 Year-to-date update，7 语言），#197 同步回 staging。Vercel 自动部署成功，冒烟通过。#192、#193 仍未合。
- **HMRC ULJ714（12-09 Jacob）**：production 应用已加 BSAS 7.0、Individual Losses 7.0、Individuals Tax Liability Adjustments 1.0（年终最低功能过关，WFG726 同一请求）。7 个非必选 API（房产 6.0、BISS 3.0、Employments 2.0、Pensions 2.0、State Benefits 2.0、Charges 3.0、Expenses 3.0）：owner 12-10 已回信确认，等 HMRC 加。
- **12-16 更新（owner 在 Developer Hub 核对 production 应用订阅）**：7 个非必选 API 已加 6 个——Property Business 6.0、BISS 3.0、Employments 2.0、State Benefits 2.0、Charges 3.0、Expenses 3.0；**缺 Individuals Pensions Income 2.0**（HMRC 没回邮件，静默加的）。另已订阅 Savings 2.0、Dividends 2.0、Reliefs 3.0、Disclosures 2.0、SA Assist 1.0（产品里没做 Assist 功能）。→ 房产季度申报（PR #198）的 HMRC 前提已满足；production 开关仍未开。
- production `HMRC_PRODUCTION_EOY_APIS` 仍是 `self-assessment-accounts-api`；新批的 API 在 production 还调不了（D-3）。production 年终页现在显示「最终申报暂不可用」+ 其他收入表单（调用全被挡），不是故障。
- **Production = main `edda61d` = staging**，今天没有发布。**待 owner 合的 agent PR：3 个**：#192（手机首屏 CTA）、#193（提醒邮件修复 + 1-06 邮件）、[#194](https://github.com/ysll2002/mtdbuddy/pull/194)（季度没结束时填的数字能保存）。
- 数字（分析日报 12-10，排除测试/自有号）：注册 57（12-09 +2，都当天完成 HMRC 授权；1 个来自 ChatGPT，首次 AI 助手渠道），完成授权 18，有记录 3，真实申报 0。12-09 GA4 会话 19，自然搜索 6（Bing 4）。近 24h hmrc_api_log 无 POST/PUT。email_sends 仍 0 行。
- 1 月窗口监控查询：`hmrc/2027-01-window/monitoring.sql`（Q1 提交、Q2 准备度漏斗、Q3 有数字未提交、Q4 邮件、Q5 token）。

## 最新（2026-12-09）
- **Production = main `edda61d` = staging**（staging 只多同步 merge `31d4394`）。今天没有发布。
- **待 owner 合的 agent PR：2 个**：[#192](https://github.com/ysll2002/mtdbuddy/pull/192) 手机首屏 CTA + £30k 文案；[#193](https://github.com/ysll2002/mtdbuddy/pull/193) 修提醒邮件 + 1-06「现在可以提交了」邮件（必须 1-05 前上 production）。
- ⚠️ **季度提醒邮件从未发出**：production `email_sends` 0 行（daily cron 调 mtd-reminder 一直 401）。修复在 #193。
- 数字（分析日报 12-09，排除测试/自有号）：注册 55（昨日 0），填 NINO 21，完成 HMRC 授权 16，有记录 3 人（152 条），真实申报 0。近 24h hmrc_api_log 无 POST/PUT。12-08 GA4 会话 35（Facebook 分享 5 人，0% 滚动）。
- HMRC：ULJ714 等批（M1）；SDST 年中加入义务询问 12-08 已发，等回复。
- 邮件：Zoho → Gmail 转发已生效（O-1 完成）。

## 最新（2026-12-08）
- **Production = main = staging**（main `edda61d`，12-08 第七次发布 #190，同步回 #191 `31d4394`）：#189 年中加入用户第一期的说明框。Vercel 自动部署成功，冒烟 / 和 /login 200。
- **Production = main = staging**（main `16c1f6b`，12-08 第六次发布 #187，同步回 #188 `c3504af`）：#186 个人端去掉「Your next submission」卡片。Vercel 自动部署成功，冒烟 / 和 /login 200。
- **Production = main = staging**（main `a3fde31`，12-08 第五次发布 #184，同步回 #185 `59b353b`）：#183 个人端去掉 Add records 按钮和 Records 链接（记录仍在底层，提交前照常核对）。Vercel 自动部署成功，冒烟 / 和 /login 200。
- **Production = main = staging**（main `0ed6711`，12-08 第四次发布 #181，同步回 #182 `9317a42`）：#180 季度页营业额标签改成「Turnover from {start} to {end}」。Vercel 自动部署成功，冒烟 / 和 /login 200。
- **Production = main = staging**（main `d31b0ee`，12-08 发布 #170）。本次包含两项：
  - #169：删掉 `/onboarding` 假页面（它要求填 Gateway 账号密码），现在 308 跳到 `/dashboard`。owner 要求，冒烟通过。
  - #168：sandbox 专用请求头，在 production 里不起作用。
- HMRC ULJ714：owner 已于 12-07 回信 Rekha，附上 Losses PUT 204 的证据。**等 HMRC 批准**（M1）。
- 用户 Paul、Vance：owner 已于 12-07 回信。
- 每日 agent：定时任务 12-07 重新启用，08:40 运行，RUNBOOK v2（项目负责人模式）。它读云端分析 agent `trig_01KKM4VKC6TEKdjFkPb6uwGz` 07:55 发的「[MTD Buddy] 日报」。
- 过期 open PR：#21–#25、#73（stg-021，待清理）。
- **Production = main = staging**（main `4b95065`，12-08 第三次发布 #178，同步回 #179）：#175 sandbox 付款 Check 链接、#176「你下一次向 HMRC 提交」卡片 + 季度页文案（7 语言）、#177 去掉只有日期的 SA 付款提醒。这次 Vercel webhook 正常自动部署。
- **Production = main = staging**（main `dd96d40`，12-08 第二次发布 #173，同步回 #174）：#172 修复 dashboard 页面在 session 为空时崩溃，现在跳 /login，production 已验证。⚠️ 这次 Vercel 没收到 main 合并的 webhook（GitHub 上没有 Vercel 状态），是用 Vercel API 按 main 的 sha 手动建的 production 部署。以后发布后 5 分钟内没有新的 production 部署，就照这个办法补。
- Vercel：O-2 已授权，本地能读部署和 7 天报错汇总。Hobby 计划逐条运行日志只保留 1 小时，事后排查单个用户靠不上，要靠自建埋点。

## 2026-12-07 指标快照（production，排除 owner 找人注册的号和 owner 自己的号）
- 注册 54（近 7 天 2，近 30 天 7；GOV.UK finder 收录 11-20 后 7 个）；其中代理号 1 个，代理客户 0。
- 连过 HMRC 21 人（finder 收录后注册的 5 人；近 7 天新连 2）。有手动记录的 3 人。
- **通过 App 的真实申报：0**。下一个可提交窗口 2027-01-06 至 02-07（6 Apr–5 Jan 累计更新）。
- 会计所冷邮件 3 批 60 封：0 点击、0 回复。
- mtd-reminder 只在截止前 10–18 天发（约 1-20 至 1-28），窗口 1-06 开时没有提醒。

## 2026-11-27 改名 MTD Buddy ✅ 已上线
- **Vercel 项目已改名 `mtdbuddy`**（同一个 ID prj_hXqav…）。deploy.yml 按 ID 链接（PR #92，staging `bf2c307`），改名后 staging 部署成功。API 调用一律用项目 ID。Google 登录页的应用名已改成 MTD Buddy，主页、隐私、条款链接都指向 mtdbuddy.com。Supabase 项目显示名已改成「MTD Buddy」和「MTD Buddy Staging」（ID、连接地址都没变；组织名还是 EasyTax）。
- **Production = main = staging = `de5f230`**（2026-11-28 owner 批准；PR #97 发布 #96：首页按钮「For sole traders」改成「For individuals」，副标题「Free — file your own MTD quarterly updates and VAT returns」，7 种语言；冒烟通过）。上一版 `4a466f8`（2026-11-28 owner 说「Yes, release」；PR #95 发布 #91 staging 改到 staging.mtdbuddy.com、#92 deploy.yml 按项目 ID 链接、#93/#94 首页 hero 改成「For sole traders」/「For accounting firms」两个入口。production 由 Vercel Git 集成部署，冒烟：首页 200 有新按钮、/register、/agent/register、checker 200，easytax.vip 308）。上一版 `3387944`（2026-11-27 PR #90 发布 #88 大号「HMRC recognised」徽章、全站不再用「approved」，#89 顶部横幅改成「MTD Buddy is HMRC recognised」；owner 授权）。更早一版 `712add7`（2026-11-27 PR #87 发布 #86：首页「HMRC-recognised software」徽章、页脚一行和 FAQ，都链接到 GOV.UK finder，owner 授权）。上一版 `70c4c05`（2026-11-27 owner 说「发布」；PR #85 = #82 filing-window 指标、#83 激活邮件修正、#84 改名 MTD Buddy；无迁移）。
- 网站是 **https://mtdbuddy.com**。easytax.vip 和 www.* 都 308 跳转到这里（保留路径和参数）。**staging 是 https://staging.mtdbuddy.com**（PR #91，`395b83e`）：staging.easytax.vip 308 跳转过来，deploy.yml 每次把两个域名都指向新部署；preview 的 NEXTAUTH_URL 已改。staging 的 HMRC_REDIRECT_URI 已改成 `https://staging.mtdbuddy.com/api/auth/callback/hmrc`（owner 已在 sandbox 应用加好，HMRC 授权页已验证接受）。⚠️ sandbox 应用名还是「EasyTax Sandbox」。
- production 环境变量：`NEXTAUTH_URL=https://mtdbuddy.com`，`HMRC_REDIRECT_URI=https://mtdbuddy.com/api/auth/callback/hmrc`，`REDIRECT_OLD_DOMAIN=1`；`RESEND_API_KEY` 换成新 Resend 账号（lilin.gabriel+mtdbuddy@gmail.com，mtdbuddy.com 已验证）的 key。preview 还剩一个无害的 `MAIL_FROM_DOMAIN=easytax.vip`，因为删除 API 要交互确认。
- 邮件：收信用 Zoho Mail EU（lin@mtdbuddy.com，别名 hello@、privacy@、support@），发信用 Resend。DNS 在阿里云。
- 冒烟测试通过：7 个页面都没有 EasyTax 字样；Google 登录端到端能进 dashboard；HMRC authorize 接受了新 redirect URI（没有点继续）；重置密码邮件 Delivered。生产库 22 篇 tax_articles 已改名。
- **待 owner**：
  - Developer Hub 里 production 应用名还是「EasyTax VIP」（HMRC 授权页会显示），要改成 MTD Buddy；
  - 发 Kelly 草稿 r7915699038709906066（改名已完成 + finder 链接加 utm + 勾 VAT）；
  - Search Console 做 Change of address；GA4 数据流网址改成新域名；
  - 注册 mtdbuddy.co.uk；查 UKIPO 商标。

## 2026-11-26 流量与注册（GOV.UK finder 11-20 收录后）
- 英国真实访问（去爬虫、去 HMRC 回跳）：收录前一周 27 → 收录后一周 36；有效访问 15 → 25；搜索 17 → 19 基本没变，增长在 Direct（finder 链接 rel=noreferrer，点进来显示为 Direct）。
- **真实自然注册：3 个**（全在 11-24，无来源、落地 /，都连了 HMRC，0 申报）。另有 3 个是 owner 找人注册的，统计必须排除（名单只在本地 memory `easytax-owner-invited-test-signups`，不进 git）。11-21 两个 agent 号是 owner 自测。
- PR #83 的激活邮件跳过 <14 天新号，这 3 个真实用户目前没人跟进。

## 2026-11-25 最新
- **Production = main = staging = `2d7486e`**（2026-11-25 21:4x UTC 上线，owner 授权；PR #80 经 #81 发布：注册拒绝原因入库 register_failed、Google 注册计入 register_completed + GA beacon；无迁移；冒烟通过）。
- 上一版 production：`e240b82`（2026-11-25 14:50 UTC 上线，owner 授权；PR #74–#78 经 #79 发布）。production 库已先跑 20261124_property_records、20261125_sa_filings_unique_per_source。冒烟通过（首页/登录/注册/session 200，dashboard 跳登录，无错误日志）。年终和 SA Accounts 在 production 被 HMRC_PRODUCTION_EOY_APIS（未设）挡住。季度申报 2026-27 已改 cumulative。
- sandbox 全量测试 2026-11-25 完成（hmrc/2026-11-eoy-subscriptions/SANDBOX-RUN-2026-11-25.md）：108 个年终端点 105 成功、3 个要等 2027-04-06；agent 声明未测。
- Vercel 项目已改回 `easytax`（prj_hXqav…）；空项目 `easytax-stray-empty` 已于 2026-11-25 删除（owner 同意）。

## 2026-11-24

- staging = `0628843`（PR #62–#74）；production = `b402c50`（到 PR #72）。PR #74（年终全套 108 个端点 + 房产 records）**只在 staging**，迁移 `20261124_property_records` 只上了 staging。
- HMRC 2026-ULJ714：年终订阅被退回，需要全量 sandbox 测试 + 新 checklist，计划见 `hmrc/2026-11-eoy-subscriptions/TESTING-PLAN.md`。SDST WFG726 仍在等。 **2026-12-07 ULJ714 Rekha 回复：只剩 Losses PUT；已用 sandbox 头 suspend-temporal-validations 拿到 204（PR #168），回信草稿待 owner 发。**

## HMRC

- 🎉 **2026-11-11 Production 已批准**（CMQAA-923 / 2026-NQM717，John Morris）：`EasyTax VIP`（ID 50b9bae2-5fa2-4145-a932-cb087495a255）获批 11 个 ITSA API + VAT (MTD) API；ITSA FPH 评估通过；重复应用 `EasyTax.VIP` 已拒。没批的只有 Check a UK VAT Number 2.0（代码没用到，11-13 草稿里撤回，**草稿待 owner 发**）。
  - 按 RUNBOOK 第 3 节，**compliance 护栏已解除**（production 审批已通过）。
  - 待办：① CMQAA-712 回复草稿**发之前先改价格**：草稿写的「非免费 £20+VAT」已过时，main 从 10-14 起完全免费（PR #31）② 用户 Paul 邮件：两张表已填好，在 `hmrc/2026-11-software-choices/`（填表人姓名留空待 owner 填）；附件里的「Complete Initial Set-up Process」是要 owner 在 Developer Hub 点「I have finished」，没有要填的内容；回信草稿在 `hmrc/2026-11-software-choices/reply-to-paul-anderson.md`，待 owner 发。owner 想申请 final declaration、property 和 CT600，已在回信里问 HMRC 流程。**列表上线前先修 stg-010**（/mtd-software 仍声称支持 CT600、final declaration、landlord），并发布无障碍声明页 ⑥ WCAG 表里承诺修复的项（对比度、autocomplete、skip link、页面标题、焦点样式、提交前确认步骤）③ 第一次 live VAT 提交后 14 天内报 VRN ④ **网站文案从「测试/待审批」改成「可以真实报税」**（owner 11-11 提出，还没做；同时要修 stg-010 的夸大声明）⑤ 每月 FPH 状态邮件，Developer Hub 团队成员要保持最新。
- 以下是批准前的历史记录：
- Production 审批（历史）：PENDING。App 已完整对接 HMRC sandbox（ITSA + VAT 两条路径都有调用）。
- FPH 审查进行中，对接人：Aleesah Sher / Ciaran McLaughlin（HMRC）。
- ✅ **申请窗口问题已解决（2026-10-04，HMRC Louise Tarpy 的正式说明）**：8-10 之前提交的申请继续审。我们 7-08 提交，**在范围内**。
  但不达标会被拒。被拒后要等 2027 年初公布的 2027–28 流程是**推断**，HMRC 没有明确说，也没说能否在原申请内补材料重提。readiness 标准包含 ToU「accurate representation」和 AI 内容审核条款。
- ⚠️ **新风险（2026-10-04 发现）**：多个公开营销页（`app/*-alternative/page.tsx`、`app/mtd-software`、`app/self-assessment-software`）
  声称 EasyTax 能提交 CT600、final declaration、Self Assessment、landlord/property 收入，但代码里没有这些提交功能，
  和我们向 HMRC 声明的「仅年内季度更新、仅 self-employment」以及 dashboard 页脚的说明矛盾。见 BACKLOG stg-010。
- **2026-09-24 12:25 UTC HMRC FPH 团队回信**（ITSA 工单 CMQAA-923 / 2026-NQM717，Aleesah Sher）：
  审了 2026-09-23 12:16–12:17 UTC 的 sandbox 流量（11 个 ITSA API）。
  - `Gov-Client-Multi-Factor`：同意省略（继续不发；将来加了应用内 MFA 要通知 HMRC）。
  - `Gov-Vendor-License-IDs`：「Header required」。和 8 月 VAT 工单 CMQAA-712 的结论冲突（当时 userId 哈希被判为 dummy 值，所以删了）。
  - 他们要求：修正 → 用 Test API 验证 → 用**不同设备和不同用户**再提交一批请求。
  - 正面信号：截止日（9-15）之后他们还在审我们的申请。
- **owner 选了方案 A（2026-09-25）**：先回信解释、不改代码。回信草稿已存进 Gmail（在该 HMRC 线程里，未发送），
  内容：正式通知按次收费（£20+VAT/每次申报）但不发许可证密钥所以省略 License-IDs、请求像 MFA 一样记录；承诺用不同设备和用户重测；
  并问截止令的影响。**owner 已在 2026-09-25 16:01 UTC 发出；HMRC 9-29 回复已转给 FPH 团队，等结果。**
- **2026-10-10 sandbox 覆盖测试**：第一次 56/65（8 个 429，是两轮同时在跑）→ owner 单标签页重跑 **64/65**，只剩预期的 VAT DUPLICATE_SUBMISSION（stg-012）。还没做：HMRC 要求的不同设备、不同用户重测。
- 影响：**pre-revenue**。2026-10-14 起网站**完全免费**（PR #31，`lib/pricing.ts`）。production main = `d17a0c2`。

## 指标（2026-10-10 08:23 UTC，对比 2026-09-23 18:34 UTC）

| 指标 | total | 24h | 7d | 30d |
|---|---|---|---|---|
| 注册 | 50 (+2) | 0 | 0 | 5 |
| HMRC 连接 | 18 (+0) | 0 | 1 | 5 |
| 银行连接 | 1 (+0) | 0 | 0 | — |
| 申报 | 0 (+0) | 0 | 0 | 0 |

- 7d 注册仍为 0；17 天里新增 2 个注册。
- 注册 → HMRC 连接转化率：36%
- MRR：£0 · 距 £10,000/mo 目标：**£10,000**

## 流量北极星（human unique visitors）

- 7d：human visitors 32 / pv 39，human_share 90.7%。30d：human visitors 117 / pv 174。
- 7d engagement：7 个访客有 page_engaged，avg 滚动深度 24%。
- **GA4 7d：google organic 17 用户 / 18 sessions（09-23 是 6）**· direct 14 · `test-www.tax.service.gov.uk` 1（sandbox 回跳）· accounts.google.com 1。bing 这周 0。
- 首页 `/` 7d 21 UV，其次 /mtd-deadline-checker 3 UV。
- 转化：visitor_to_register 7d 0%，30d 2.6%。

## 漏斗埋点

- 埋点起始 2026-09-03，36.7 天数据，窗口不再截断。
- `never_fired` 仍有 11 个，和 09-23 一样（PR #24 仍未合）。
- 诊断结论见 BACKLOG stg-002：真 bug 已修在 PR #24；article_cta_click 等是流量太小；
  calendar_cta_click / reactivation_sent / share_* 是未建功能；launch_subscribed 已废弃；
  schedule_sent 缺服务端 track()（stg-002b）。

## Deployment 状态

- **最新：Production = main = staging = `e240b82`（2026-11-25，见顶部）。** 下面是旧记录。

- **staging = `40df790`**（比 production 多 PR #62；**上线前 production 库要先建 hmrc_api_log**）。
- **Production = main = `5695c33`**（2026-11-16 15:00 UTC 上线 PR #61，owner 授权；冒烟通过）。
- 上一版 production：`3d085d6`（2026-11-16 14:46 UTC 上线，owner 授权；含 PR #50–#60；production 库已先建 agent_api_log；冒烟通过，公开页面无夸大声明）。
- **任务列表两个 bug 已修并上线（PR #61）**：/api/hmrc/tasks ① taxYearFor 把 4 月 1–5 日算进下一税年（6 Jan–5 Apr 2019 显示成 2019-20）② 预缴款（POA1/POA2/Balancing）是按日历凭空生成的，永远不会标为已完成，对所有用户都显示 overdue，且 POA 的税年标签错（31 Jan 2026 的 POA1 属 2025-26，标成 2024-25）。
- **owner 对话里的改动直接合进 staging，不用问**（2026-11-15 owner 授权；main/production 仍要明说；定时 agent 不适用）。
- 上一版 production：`ea28c1f`（2026-11-15 14:09 UTC 上线，owner 授权；含 PR #45–#49；production 库已先加 ai_categorised 列；冒烟检查通过）。f25b383 于 2026-11-15 09:31 UTC 上线，owner 授权；比 1a2afdd 多了 PR #44：藏起 Company Tax。
- 原 production 记录：**Production = main = staging = `1a2afdd`**（2026-11-14 22:23 UTC 上线，owner 授权「把 staging 的改动都发布到 production」）。包含：PR #36（去掉银行连接，改手动录入 + CSV）、#37（代理模式，production 里被 HMRC_ENV 挡住）、#38（CSV 修复）、#40（dashboard 清理）、#43（导航去掉 Records），以及另一会话直接合进 main 的 #39（去掉 dashboard footer 的范围说明）和 #41（语言/Homepage 移到侧边栏；#42 的做法在合并冲突时被它取代）。
- **production 库已建** `business_records`、`agent_connections`、`agent_clients`，`sa_filings.client_id`（两个 migration 20261114 / 20261115，2026-11-14 owner 授权）。
- **production 只从 main 构建**。本 agent 的 PR 都对 `staging`，要上线还需 staging→main（stg-008）。
- 另一系统 / 其他会话会直接往 main 合 PR：合并前先 `git log origin/staging..origin/main`。

## 另一套独立的自动化增长系统

见 BACKLOG stg-001 与 memory `easytax-dual-automation-systems`。2026-10-10 无新 PR，仍需 owner 决定分工。

## 在飞的分支

- **Production = main `b009255` = staging（`fa7511e`，内容一致）**（2026-12-06 PR #160 发布 #156–#159：详细年终表单翻译、未授权提示链接放句尾去错误码、HICBC 只从 2025-26 显示、白话表单输入框对齐；无迁移；冒烟通过；PR #161 同步回 staging）。GitHub 仓库已改名 ysll2002/mtdbuddy，Vercel 部署正常触发。 **2026-12-06 owner 批准打开 SA Accounts**：Vercel production 加了 `HMRC_PRODUCTION_EOY_APIS=self-assessment-accounts-api`，已 redeploy（`mtdbuddy-2aexvj1hu`），冒烟通过；付款卡片改为显示 HMRC 真实欠款。production 日志里还没有 SA Accounts 调用，要等有用户打开 dashboard 后看第一条结果。年终接口仍未加（等 WFG726 批准）。
- **Production = main `26d5a0d`**（2026-12-06 PR #166 发布 #165：季度任务 id 改用日期，每个季度都显示；无迁移；冒烟通过；已同步回 staging）。
- **Production = main `52e5754`**（2026-12-06 PR #163 发布 #162：记录 HMRC obligation 日期到 hmrc_obligation_log；迁移已先在 production 执行；冒烟通过；已同步回 staging）。查 Paul 等用户实际拿到的申报期：`select created_at, obligations from hmrc_obligation_log where user_id = …`。
- **Production = main `5dd10f5` = staging（`109ef86`，内容一致）**（2026-12-06 PR #145 发布 #144：未结束季度不能提交、HMRC 报错改人话、日志 error_code；迁移已在 production 和 staging 执行；PR #146 同步回 staging）。
- **Production = main `7e5cc83` = staging（`a736837`，内容一致）**（2026-12-06 PR #148 去掉季度页预估税款、PR #151 去掉个人资料页身份卡片、PR #154 简化「HMRC 未授权」提示；都已同步回 staging）。
- **Production = main `93d13cb` = staging（`1f412b5`，内容一致）**（2026-12-05 PR #142 发布 #141：所有登录后页面 7 语言翻译；冒烟通过；PR #143 同步回 staging）。
- **Production = main `23e7ee1` = staging（`73555e9`，内容一致）**（2026-12-05 PR #139 发布 #135–#138：年终第 3 步其他收入全部改成白话页面；冒烟通过）。
- **Production = main `04c3499` = staging（`9a88518`，内容一致）**（2026-12-05 PR #133 发布 #132：年终表单卡片不再重复问税年，简单模式隐藏 sandbox 场景；冒烟通过）。
- **Production = main `0874ddf` = staging（`d3f857a`，内容一致）**（2026-12-05 PR #130 发布 #127 年终页去 tab 合成一个流程、#128 其他收入改 9 个勾选问题（完整端点只在 sandbox）、#129 税年下拉；之前 #125 发布 #123/#124，#121 发布 #120 去 VAT 卡片）。production 年终页在 HMRC 批准年终前仍显示「暂不支持」。
- **Production = main `fde4581` = staging（`e2dfef0`，内容一致）**（2026-12-05 owner 说「同步到production」；PR #118 发布 #105–#117：季度页手填/上传 CSV 两种方式 + 确认页；Self Assessment 只分 Upcoming/Done、年终 final declaration 作为任务、Tax Tasks 页重定向、filing history 按钮；sandbox 标签；年终 SE annual 端点仍被 HMRC_PRODUCTION_EOY_APIS 挡着。无迁移，冒烟通过。PR #119 同步回 staging）。⚠️ production 里计算页入口只在年终页，而年终页在 production 显示「暂不支持」，所以用户找不到计算入口——owner 12-05 决定暂不加回。
- PR #116（2026-12-05，**已合进 staging** `28a7676`）：季度提交后显示确认页，按钮「View filing history」和「Back to Self Assessment」（取代 #115 的自动跳转）。成功页还没在 staging 实际提交测过。staging 比 production（`51fd1d1`）多 #105–#116。
- PR #114–#115（2026-12-05，**已合进 staging** `6b61539`，已实测）：季度页 Tab 跳过 ⓘ；Tax Tasks 页重定向到 Self Assessment；个人提交季度更新后直接回 Self Assessment 并显示「已发送」+ 计算链接。staging 比 production（`51fd1d1`）多 #105–#115。
- PR #112–#113（2026-12-05，**已合进 staging** `afaff6f`，已实测）：dashboard 去掉 records/计算/年终三张卡片；Self Assessment 只分 Upcoming / Done；年终 final declaration 作为 Upcoming 任务（2026-27，2028-01-31）。计算页入口在季度提交成功页。staging 比 production（`51fd1d1`）多 #105–#113。
- PR #108–#111（2026-12-05，**已合进 staging** `7a884e2`，已实测）：季度页简化成「手填 / 上传 CSV」两个按钮，然后提交；去掉 Refill from records 和 See all records。staging 比 production（`51fd1d1`）多 #105–#111；#111 修了窄屏半宽和按钮样式。
- [PR #107](https://github.com/ysll2002/easytax/pull/107)（2026-12-05，**已合进 staging** `1630d88`，已在 staging 实测）：季度申报页没有记录时也能手填数字；继续时存成调整记录再汇总提交。staging 比 production（`51fd1d1`）多 #105、#106、#107。
- [PR #106](https://github.com/ysll2002/easytax/pull/106)（2026-12-05，**已合进 staging** `c74fe98`，已在 staging 实测）：sandbox 显示「Test data」横幅、付款显示「Test charge」；一年以前到期的欠款折叠进「Earlier balance」。staging 比 production（`51fd1d1`）多 #105、#106。
- [PR #105](https://github.com/ysll2002/easytax/pull/105)（2026-12-02，**已合进 staging** `1f10596`）：年终 workspace 加 SE 年度提交 PUT/GET/DELETE（WFG726 第二轮唯一缺口）。SE 年度三个端点已在 sandbox 调用成功（12-02 22:30 UTC），回信草稿待 owner 发。全量测试日志 ~12-25 过期，需重跑。
- **Production = main = staging**（2026-12-01，main `51fd1d1`）：#102 发布 App 接口 /api/mobile/v1 + /delete-account + M 图标；#103 修 .vercelignore（之前把 app/api/mobile 也排除了）。App 调 HMRC 在 production 关着（MOBILE_HMRC_ENABLED 未设）。App 登录后页面仍未用真实账号测过。
- [PR #100](https://github.com/ysll2002/easytax/pull/100)（2026-12-01，**已上线** main `083e361`，owner 授权）：停掉 daily-article cron 和「N 天没发布」提醒邮件。production 现在只剩 /api/cron/daily（08:30）。main 已同步回 staging（PR #101）。staging 上还有 #98（App + /api/mobile）和 #99（/delete-account、M 图标）没进 main。
- [PR #99](https://github.com/ysll2002/easytax/pull/99)（2026-12-01，**已合进 staging** `f087b35`）：/delete-account 页（Play 要求）、favicon E→M、App 删号文案。待决定：隐私政策「银行流水保留 6 年」和「30 天内删除记录」不一致。
- [PR #98](https://github.com/ysll2002/easytax/pull/98)（2026-11-30，**已合进 staging** `c2a1882`，staging 部署成功；还没进 main）：原生 iOS/安卓 App（`mobile/`，Expo）+ `/api/mobile/v1`。动了 lib/hmrc.ts（MOBILE_APP_VIA_SERVER 头）和 HMRC 回调（mobile state）；生产默认禁止 App 调 HMRC（`MOBILE_HMRC_ENABLED=1` 等 SDST 回复；**询问邮件 owner 已于 2026-12-01 发出，工单 2026-ZDU134**，问：现有生产应用能否加 MOBILE_APP_VIA_SERVER、Public-Port 可否省略、要不要 sandbox 测试证据）。staging 有 Vercel 保护，App 要连 staging 需 bypass token；登录后页面尚未实测。
- **HMRC Software Choices 上架（2026-11-16 用户 Paul 回信）**：本周五（2026-11-20）更新时加入 gov.uk Software Choices。Paul 问列表是否标注无障碍功能 → 已起草回信（Gmail 草稿，答 Yes + 指向 /accessibility，Property Business API 以后找 SDST 带测试证据申请），**待 owner 发**。附了非强制收入类型对应 API 表（UK interest→Individual Savings Income 等）。**stg-010 已修并上线 production（PR #60，2026-11-16）**；PR #39 删掉的 dashboard 不支持收入类型提示也还没确认。
- **HMRC 工单 2026-RTI609（Bulk Data File List API，关税数据）**：owner 11-14 在 production 应用 EasyTax VIP 上申请过（审批中，所以控制台不显示勾选）。owner 2026-11-16 决定继续申请。sandbox 三个端点已调用成功：TARIFF-DAILY 18:46:00、MONTHLY 18:46:00、ANNUAL 18:46:01 UTC（2026-11-16，HTTP 200，用 staging sandbox app 的 client credentials）。表已全部填完（`hmrc/2026-11-bulk-data-file-list/`）。提交表格的回信草稿 r4324883775115802728 已建（带附件，因附件不能挂在线程回复上，是线程外新草稿，主题同 RTI609），**等 owner 发送**；旧的「撤回」草稿已删。
- **HMRC Agent Authorisation 2.0 production 申请（2026-11-16 回信，Patrick Gordon）**：要 sandbox application ID + 6 个端点的测试时间戳（Create / Get all 30 天 / Get by id / Cancel / Relationship status / De-authorise）。2026-11-16 13:55–13:57 UTC owner 在 staging 点完，6 个端点全部 2xx（agent_api_log 有记录；HMRC sandbox 不返回 X-Correlation-Id）。已在 Gmail 起草回信（草稿，回复 Support Ref 2026-CRJ844 线程，sandbox app ID 30fb333c-45de-4ce3-9ffa-c3c0beb809e8），**等 owner 自己发**。之后 owner 重新邀请 Alex/Iona（都 pending）；Alex 新邀请 AB7WWMDX6XC8L 已由我用 Test Support 接受（204）。 **证据已于 2026-11-16 14:12 UTC 发出（工单 CRJ844），等 SDST 回复（承诺 2 个工作日）。不需要重新申请。**
- [PR #60](https://github.com/ysll2002/easytax/pull/60)（2026-11-16，**已上线**）：stg-010。公开页面只写实际能提交的：MTD ITSA 季度更新（自雇）+ MTD VAT。去掉 SA100/SA105、final declaration、房产/landlord、CT600、公司账目的提交声明：首页 7 语言、/mtd-software、/self-assessment-software、9 个 alternative 页、/pricing、layout 元数据/JSON-LD、邮件、llms、条款 §3 服务列表和隐私法律依据一行。/landlord-tax-software 重写为如实页面（暂不支持房产收入，链 GOV.UK 软件列表）。staging 上抓取核对，剩下的 CT600 都是「does not file」。
- [PR #59](https://github.com/ysll2002/easytax/pull/59)（2026-11-16，**已合进 staging** `d5dcba1`）：sandbox 按钮显示进度、结果显示在授权卡片内；刚被接受的请求遇到 relationships 500 时保留 authorised。Iona 已 Authorised；Alex 因 HMRC 500 仍 pending，需再点 Check。
- [PR #58](https://github.com/ysll2002/easytax/pull/58)（2026-11-16，**已合进 staging** `d2871ad`）：sandbox 专用「Simulate client accepting / declining」按钮（调 Test Support API，再从 HMRC 读回状态；production 不显示、服务端拒绝）。以后 sandbox 测试不用再找我手动接受。
- [PR #57](https://github.com/ysll2002/easytax/pull/57)（2026-11-16，**已合进 staging** `1fe64fb`）：新增 GET /agents/{arn}/invitations（Check authorisations 先调它）；新表 agent_api_log 记录每次代理 API 调用（端点名、状态、correlation id、时间），staging 库已建。用来给 HMRC 出时间戳。
- [PR #56](https://github.com/ysll2002/easytax/pull/56)（2026-11-15，**已合进 staging** `db03e3c`）：代理客户页去掉整个 records 区块（列表、添加、导入、AI 助手），客户记录改为只在季度申报页上传；客户表已授权的 Next step 改为 File updates。个人用户自己的 Records 页（/dashboard/reconcile）不变。
- [PR #55](https://github.com/ysll2002/easytax/pull/55)（2026-11-15，**已合进 staging** `15adce9`）：View submission 改绿色，大小同 Prepare update（取代 #53 的蓝色）。
- [PR #54](https://github.com/ysll2002/easytax/pull/54)（2026-11-15，**已合进 staging** `5d615d6`）：全站数字输入框滚轮不再改数字（根 layout 挂 NoWheelNumberInputs）。
- [PR #53](https://github.com/ysll2002/easytax/pull/53)（2026-11-15，**已合进 staging** `9b87ecd`）：Done 里 View submission 改成蓝色按钮，展开后显示 Hide submission。
- [PR #52](https://github.com/ysll2002/easytax/pull/52)（2026-11-15，**已合进 staging** `8cf4cc7`；还没进 main）：季度申报页可直接上传 CSV（存进 records、本季度新行 AI 分类、自动预填），打开页面自动填数；**每个数字可改，改动在 Review 时存成调整记录（日期=季度末）再重新汇总**（owner 选的方案，保 MTD In-Year #6）。submit-quarter 新增服务端校验：提交数字 ≠ 该期 records 汇总 → 409（个人和代理都适用，动了 app/api/hmrc）。
- [PR #51](https://github.com/ysll2002/easytax/pull/51)（2026-11-15，**已合进 staging** `cb22084`；还没进 main）：客户页 Done 里每条 EasyTax 提交可展开 View submission（turnover、8 类费用、合计、净利润、提交时间、HMRC periodId）；代理提交的总额先四舍五入到分。
- 代理 sandbox 已调用：POST/GET invitations、POST relationships、ITSA business details/obligations/提交季度（Alex 2018-19 Q2 成功）。**未调用**：DELETE invitations（取消）、PUT deauthorise-client、所有 VAT 服务路径、VAT obligations/提交（没有 VAT 客户）。HMRC 审批前要补。
- [PR #50](https://github.com/ysll2002/easytax/pull/50)（2026-11-15，**已合进 staging** `83140cb`，owner 授权；还没进 main）：代理客户页 What's due 拆成 To do / Done；EasyTax 提交过的季度即使 sandbox 仍报 open 也算 Done（防重复提交）；取代原 Submitted for this client 区块。
- [PR #49](https://github.com/ysll2002/easytax/pull/49)（2026-11-15，**已上线** `ea28c1f`，owner 授权；还没进 main）：Obligations API 3.0 返回小写 status（open/fulfilled），代码比较 'Open'/'Fulfilled' → 代理客户页 What's due 永远「Nothing open」，个人 tasks 已提交季度也不显示完成（**production 可能也受影响**）。在 lib/hmrc.ts getObligations 统一转大写开头。
- 代理模式进度：Alex Lawrence ITSA 已 Authorised（2026-11-15，用 Test Support API 接受）；CSV 514 条导入，AI 分了 283 条、229 条留 Unreviewed（比例偏高，可调）。sandbox 返回的季度是 2018-19 Q2（2018-07-06 – 2018-10-05）；已在 staging 库给 Alex 插 6 条该季度测试记录（描述带 "(sandbox test)"，收入 £4,425.50、费用 £316.34）。下一步：Pull from Records → 提交。
- [PR #48](https://github.com/ysll2002/easytax/pull/48)（2026-11-15，**已上线** `bf14009`，owner 授权；还没进 main）：CSV 导入后 AI 自动分类（owner 要求「不需要人工手动分类」）。不确定的留 Unreviewed，AI 分的带「✦ AI」标记、用户一改就清除（隐私政策写了 AI 分类会呈现给用户审核）。新列 `business_records.ai_categorised`：**staging 库已加，production 库上线前必须先加**（records API 会 select 这一列）。staging 已部署，路由未登录返回 401 正常；AI 调用本身等 owner 在 staging 导 CSV 实测。
- [PR #47](https://github.com/ysll2002/easytax/pull/47)（2026-11-15，**已上线** `d6a3a53`，owner 授权；还没进 main）：记录页 CSV 导入的 Choose file 改成按钮样式。
- [PR #46](https://github.com/ysll2002/easytax/pull/46)（2026-11-15，**已上线** `2ac2071`，owner 授权；还没进 main）：dashboard 首页去掉 Quick access / Business records。
- **sandbox 里客户接受授权**：HMRC sandbox 没有客户确认网页（clientActionUrl 404），要用 Agent Authorisation Test Support API：`PUT https://test-api.service.hmrc.gov.uk/agent-authorisation-test-support/invitations/{id}`（开放接口，Accept `application/vnd.hmrc.1.0+json`，Content-Length 0；DELETE 为拒绝）。2026-11-15 已用它接受 Alex Lawrence 的 ITSA 邀请（AYJJ3W41GOLXJ，204）。
- [PR #45](https://github.com/ysll2002/easytax/pull/45)（2026-11-15，**已上线** `c8d922d`，owner 授权；**还没进 main**）：代理客户表加「Next step」列（等待客户 → Send link to client；未请求/被拒/过期 → Request authorisation；已授权 → Records and updates），直接跳到客户页对应区块。
- **代理模式 sandbox 测试进度（2026-11-15）**：sandbox app 原来只订阅了 Agent Authorisation **3.0**，代码用 **2.0** → RESOURCE_FORBIDDEN；owner 加订 2.0 并重新以代理登录后，给 Alex Lawrence（EW777236A）发 ITSA 邀请成功（Waiting for client）。下一步：客户在无痕窗口接受 → Check with HMRC → 提交季度。代理登录也会经过 IV stub（填任意测试 NINO + Success 即可）。**待评估：是否迁到 3.0**（2.0 是否会退役未查）。

- [PR #44](https://github.com/ysll2002/easytax/pull/44)（2026-11-15，**已合进 staging 并上线** `f25b383`，owner 授权）：侧边栏、手机底栏、dashboard 首页卡片里藏起 Company Tax（`lib/features.ts` 的 `SHOW_COMPANY_TAX = false`）。/dashboard/company 页面仍在，直接输网址能打开；改回 true 即恢复。

- [PR #43](https://github.com/ysll2002/easytax/pull/43)（2026-11-14，**已合进 staging** `5743589`，owner 授权）：侧边栏和手机底栏去掉 Bookkeeping → Records；记录页仍可从 dashboard、Self Assessment、Company、季度申报页进入。

- [PR #42](https://github.com/ysll2002/easytax/pull/42)（2026-11-14，**已合进 staging** `a873fd0`，owner 授权）：dashboard 桌面端语言切换和 Homepage 按钮不再浮在页面右上角遮住按钮，改为单独一行。

- [PR #40](https://github.com/ysll2002/easytax/pull/40)（2026-11-14，**已合进 staging** `c486474`，owner 授权）：dashboard 去掉「Finish setting up」清单；「Filing to HMRC is not open yet」横幅订阅后不再显示，production 完全不显示（production 11-11 已开放申报，旧横幅在 production 说反了，**进 main 前 production 仍显示错误横幅**）。

- [PR #38](https://github.com/ysll2002/easytax/pull/38)（2026-11-14，**已合进 staging** `98a3ae8`，owner 授权）：修 CSV 导入几百行就 500（去重查询 URL 过长）、错误提示看不见、Revolut 导出误选 Orig amount。
- [PR #37](https://github.com/ysll2002/easytax/pull/37)（2026-11-14，**已合进 staging** `720bf8d`，owner 授权；sandbox 端到端还没跑，等 owner 在浏览器窗格登录 Vercel）：代理（agent）模式，只在 sandbox。ARN + 代理 Government Gateway 登录（agent_connections）→ 加客户发 HMRC 授权请求（Agent Authorisation API 2.0）→ 客户批准 → 用客户的记录和代理的 token 提交季度更新 / VAT。新 migration `20261115_agent_mode.sql`（staging 库已建，production 还没）。本地测了除 HMRC 代理登录以外的全部；**代理登录、邀请、提交没有在 sandbox 跑过**，卡在 redirect URI。
- （已修，2026-11-14 16:59 UTC 起 HMRC 接受 staging redirect URI，staging 的 HMRC_REDIRECT_URI 已改为 staging 域名；sandbox app 里 production URL 已被 owner 删除）原问题：**staging 的 HMRC sandbox 登录是坏的**：sandbox app 只登记了 `https://easytax.vip/api/auth/callback/hmrc`，staging 的 HMRC_REDIRECT_URI 也指向它，所以在 staging 连 HMRC 会跳到 production 然后失败。需要 owner 在 Developer Hub 的 sandbox app 加 `https://staging.easytax.vip/api/auth/callback/hmrc`（可选再加 localhost），然后改 staging 的 HMRC_REDIRECT_URI。

- [PR #36](https://github.com/ysll2002/easytax/pull/36)（2026-11-14，**已合进 staging** `f8dcd08`，owner 授权；staging 部署成功；**还没进 main**）：移除 Plaid 银行连接（没有 AISP 牌照），改为手动录入 + CSV 对账单导入，新表 `business_records`（staging 库已建，**production 库合并上线前要先跑 migration**）。季度申报、公司 P&L/资产负债表改从记录汇总。7 种语言的营销页、邮件、条款、隐私、trust、无障碍声明里的 Open Banking 说法都已删。本地连 staging 库端到端测过；axe 自动扫描没跑（加载 CDN 脚本被拦）。

- [PR #34](https://github.com/ysll2002/easytax/pull/34)（2026-11-14，**已合进 staging 并上线**，main = staging = `bce76a3`，owner 授权；main 里还有另一个会话合的 PR #33 和 #35）：年终 final declaration 流程，**只在 sandbox**，生产环境 403。修了 submitFinalDeclaration 只 trigger、不 submit 的 bug。待办：owner 给 sandbox app 订阅 BSAS 7.0 / Losses 6.0 / BISS 3.0，然后在 preview 上端到端测。存款利息的修复最终用的是 PR #33 的实现（已在 main）。PR #34 只额外加了：年度调整页接收 year-end 页传来的税年。
- [PR #32](https://github.com/ysll2002/easytax/pull/32) **已合进 main 并上线**（`a2d8b4c`，2026-11-13，owner 授权）：WCAG 修复 + https://easytax.vip/accessibility。两张 HMRC 表和 Paul 回信已同步更新。待办：线上点一遍季度申报的核对步骤；VAT 核对步骤、屏幕阅读器测试、dashboard 非文本对比度要在 2027-03-31 前完成（声明里写了这个日期）。staging 已于同日快进到 `a2d8b4c`，和 main 一致（owner 授权）。

- `agent/2026-09-22-fix-schedule-event-tracking` → [PR #24](https://github.com/ysll2002/easytax/pull/24)（待合 staging，之后还需进 main）
- `agent/2026-09-22-hero-friendly-flat-preview` → [PR #25](https://github.com/ysll2002/easytax/pull/25)（待 owner 看 Vercel preview）

- [PR #26](https://github.com/ysll2002/easytax/pull/26) **已合进 staging**（2026-10-04，owner 授权）；[PR #27](https://github.com/ysll2002/easytax/pull/27) **已合进 main**（`c8e7104`，owner 授权）。staging = main

## 待复盘的 metric

- PR #24 **上线到 production 后**（不是合进 staging 后）7 天：`schedule_requested` /
  `editorial_standards_viewed` 是否离开 `never_fired`，站内最大 CTA 的真实转化率。原定 2026-09-29，
  现在按上线日期顺延。
- HMRC FPH 团队对 9-25 回信的答复（Gmail 恢复后先查）。
- Google organic 7d 从 6 涨到 17：下次看是哪些落地页带来的。
- **Software Choices 年终功能承诺（用户 Paul, 2026-11-16）**：HMRC 要确认 2027-04 前支持 end-of-year reporting 才能列为「in development」。owner 已确认并发送（答 Yes，2026-11-16）→ BACKLOG stg-014。这是对 HMRC 的时间承诺：须在 2027-04 前拿到 SDST 批准并上线年终流程（BSAS / Calculations / Losses / final declaration）。下一步仍是 owner 在 staging 跑年终流程出 SDST 证据。
- **年终 SDST 证据（2026-11-16）**：已完成。staging `fee43cf`（PR #62–#66）。11 个端点 20:45–20:48 UTC 全成功，证据 `hmrc/2026-11-year-end-sdst/year-end-sandbox-evidence.csv`。SDST 申请草稿 r-203315455819601518 **待 owner 发送**。production 发布 PR #62–#66 前需先在 production 库建 `hmrc_api_log`（年终页在 production 仍被 IS_HMRC_PRODUCTION 拦着，SDST 批准后要去掉拦截和 sandbox 专用的「仍然申报」/BSAS 场景逻辑）。
- **HMRC 工单状态（2026-11-18 核对 Gmail）**：RTI609 Bulk Data File List 1.0 **已批准**（11-17 Nazam Arif，EasyTax VIP production）。年终 SDST 申请 11-16 20:54 已发，工单 **2026-WFG726**，仅自动回执。ASA / Agent Authorisation 2.0（CRJ844）**11-18 已批准**（Patrick Gordon），已订阅到 production 应用 EasyTax VIP。另有 11-14 的 9 个订阅申请工单（LPT621、KEL296、HCN995、NYY501、AJL884、CBZ675、RRF754、YAV656、ULJ714）只有自动回执。SDST 自动回执说 MTD IT 积压、请勿催办。
- **代理模式（2026-11-21 上线）**：代理模式已在 production 打开（当前 production = `b402c50`）。待 owner 用真实 ARN + 代理 Government Gateway 在 easytax.vip 连接并添加第一个真实客户。
- **已申报季度锁定（2026-11-21）**：PR #68 在 staging `aff2356`。2026-11-21 已上 production（两个迁移均已在 production 库执行）。注意：触发器会让「删除用户 profile」级联删记录时失败（6 年保留期内本就不该删），以后做账户删除功能要另行处理。
- **个人 / 代理账号分开（2026-11-21 已上线）**：PR #69 + #70，production = main = staging = `b402c50`。production 库已加 account_type（51 个账号均 individual）。真实登录（个人 / 代理 / 错入口提示）尚未有人测过。
- **代理事务所名称（2026-11-21 已上线）**：PR #72，production = main = staging = `b402c50`。
