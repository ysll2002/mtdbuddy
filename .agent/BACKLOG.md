# EasyTax Agent — 滚动待办

> 每日 agent 更新状态、追加新条目，**不删除历史条目**。
> 状态：`proposed` → `approved` → `in-progress` → `shipped` → `verified` / `rejected` / `stale`
>
> Owner 可以直接编辑这个文件来改优先级或否掉条目，agent 每天开工时会读。

## 3 个月增长目标（2026-12-18 起，取代下面的旧作战计划）

owner 2026-12-18 把 agent 改成**增长 agent**（RUNBOOK v3）：目标只有两个，3 个月内（到 2027-03-18）**近 30 天新注册 10,000**、**近 30 天收入 £10,000**。每天 10 个 idea → 实验 → 保留 / 舍弃，全部记在 `EXPERIMENTS.md`；日报在 `reports/`。计划线和 on/off track 的判定在 RUNBOOK 第 1 节。agent 可以自己合 staging / main、上 production、发产品邮件，不用 owner 确认。

下面的旧作战计划只保留历史；其中 M3（1 月申报准备）和 M4（首批真实申报）仍有用，作为增长 agent 的 P0 / 支撑工作。

## 旧作战计划（2026-12-07 起由 agent 主导；2026-12-18 被上面一节取代）

**目标**：2027-11 窗口 ≥1 万人报税。眼下的抓手是拿到**第一批真实申报**，并测出每个首次申报的获客成本。
**截至 12-10**：注册 57（日报口径，12-09 +2，其中 1 个来自 ChatGPT），完成 HMRC 授权 18，有记录 3，真实申报 **0**。

| 里程碑 | 截止 | 完成标准 | 谁 | 状态 |
|---|---|---|---|---|
| M1 年终 + 房产 API 获批 | HMRC 定 | ULJ714 全部订阅通过 | HMRC | **一半**：12-09 必选的 BSAS / Losses / Tax Liability Adjustments 已加到 production（年终最低功能过关）；房产 + 其他 6 个非必选 API owner 12-10 已回信确认，等 HMRC 加 |
| M2 GOV.UK finder 条目更新 | M1 后 3 天内 | 给 用户 Paul 的邮件发出：加 Tax return、UK / foreign property、VAT，链接带 utm | agent 起草，owner 发 | 等 M1 |
| M3 1 月申报准备就绪 | 2027-01-05 | ① staging 按 1-06 场景演练累计季度更新，通过；② 1-06 给已连 HMRC 的用户发的通知（文案 + 发送方式）owner 已批准；③ 窗口期的监控查询就绪 | agent | 进行中：② PR #193（12-09）等 owner 合并 = 批准文案；③ **已完成**（12-10，`hmrc/2027-01-window/monitoring.sql`，已在 production 试跑）；① 未开始（要 owner 登录 staging sandbox，排 12 月下旬）。另：#194 修了「季度没结束时填的数字不保存」，不合就没人能提前准备 |
| M4 首批真实申报 | 2027-02-07 | ≥5 个真实用户通过 App 成功提交（production hmrc_api_log 2xx） | agent 盯，owner 发信 | — |
| ~~M5 搜索广告测试~~ | — | — | — | **取消（2026-12-17 owner）**：个人免费，花钱买个人用户流量收不回成本 |
| M6 复盘 | 2027-02-15 | 各渠道每个首次申报的成本，据此定全年预算 | agent | — |

**暂停到 M6**：
- 会计所冷邮件（stg-009，60 封，0 回复）
- 原生 App 上架（等 SDST）。12-13 owner 要求重做：PR #199 已合 staging，代码和商店材料就绪；上架步骤见 OWNER_TODO A-1…A-12，SDST 回复前不提交审核。12-29 核对：App 代码自 12-13（#200）没动过，已落后网站：提前提交、「先保存数字」、多个自雇生意（服务器会要求选生意，App 没有这一步，这类用户交不了）、42 条文案不同步。**12-29 晚已全部补齐（PR #264，1.1.0 / versionCode 2）**。以后网站改了季度页、任务列表或对应文案，App 要同步改（`npm run typecheck` 只能抓文案不同步）；SDST 工单 ZDU134 自 12-01 自动回执后没有回复；12-29 19:06 UTC owner 发出补充材料。**owner 12-29 决定：等 HMRC 答复，不做「App 填数字、网站提交」的过渡版**，别再提议，除非 HMRC 拒绝或拖很久
- 社媒四平台全面开号（stg-017）。只保留 Reddit / 小红书答疑，几乎零成本
- 波兰语 / 罗马尼亚语兼职（等 owner 决定 D-2）

| id | 标题 | 状态 | Risk | Metric | 分支 / PR | 备注 |
|---|---|---|---|---|---|---|
| stg-001 | 查清两套自动化增长系统的分工 | proposed | N/A | owner 给出书面分工 | — | 见下方说明；BLOCKED，需 owner 决定。2026-09-22：main 已推进到 PR#20，仍有 #21/#22/#23 挂起 4–6 天未合，production 落后 main 0 个提交但 5 天没有新合并 |
| stg-002 | 诊断 CTA / checker 转化事件为何从未在 production 触发 | in-progress | LOW | 每个 never_fired 事件标注「代码没挂上」/「没人点」 | `agent/2026-09-22-fix-schedule-event-tracking` / [PR #24](https://github.com/ysll2002/easytax/pull/24) | 2026-09-22 完成诊断，见 JOURNAL。已修 2 个真 bug（schedule_requested 改名未接 allowlist、editorial_standards_viewed 漏 allowlist），已开 PR。article_cta_click/checker_started/checker_completed/tool_cta_click 确认代码没问题，是流量太小没人点。calendar_cta_click/reactivation_sent/share_click/share_copy 确认代码里根本不存在调用点（未建的功能，非 bug）。launch_subscribed 所属旧功能已被 DeadlineScheduleForm 取代。剩余 stg-002b：schedule_sent（邮件真发送后应打的点）在 app/api/schedule/route.ts 里完全没有 track() 调用，需要单独一天实现 |
| stg-002b | 给 /api/schedule/route.ts 的邮件发送成功路径补上 schedule_sent 的 track() 调用 | proposed | LOW | schedule_sent 从 never_fired 移除 | — | 从 stg-002 拆出来的后续项。2026-09-23 排 #3，本身满足 LOW+HIGH+IMPLEMENT-NOW，但 Top 1 是 compliance 所以当天不实现。等哪天它成为 Top 1 再做 |
| stg-003 | 用 human unique visitors 作为流量北极星，而非总 PV | done | LOW | STATE.md/JOURNAL.md 起用新口径 | — | 纯记忆/报告口径调整，非 repo 代码改动，2026-09-18 起生效 |
| stg-004 | 内容深度补课：114 篇文章 median 641 字，0 篇达标 1100 字 | proposed | LOW | archive_depth 达标篇数 | — | BLOCKED —— 属于另一套 editorial pipeline 职责范围，本 agent 只监控 |
| stg-005 | Alternative 对比页（9 个）30 天内 0 访问，考虑站外获客而非站内优化 | proposed | N/A | 9 个页面中至少 1 个 30 天内出现非 0 UV | — | 已确认非内链问题（SiteFooter.tsx 已全站互链），PROPOSE-ONLY。2026-09-22：30d 口径下 /freeagent-alternative 首次出现 1 UV，其余 8 个仍 0 |
| stg-006 | 首页视觉改版："Friendly Flat" 方向（粗描边+cobalt/yellow强调色）预览 | in-progress | MEDIUM | owner 看完 staging 预览后决定是否推广到全站 | `agent/2026-09-22-hero-friendly-flat-preview` / [PR #25](https://github.com/ysll2002/easytax/pull/25) | owner 反馈首页太像 AI 生成网站 → 出了 3 个设计方向 → owner 选中方向 C → 已应用到首页 hero（仅 hero + 公告条，SiteHeader 和其余板块未动），owner 明确要求实现，超出当日 1 项额度但因是 owner 直接指令而做，见 JOURNAL 2026-09-22。等 owner 看完 Vercel PR 预览决定：ship it（合 staging）/ 调整方向 / 推广到全站（更大范围的改动，需要单独评估） |
| stg-007 | 向 HMRC 书面确认在审 ITSA 申请是否受截止令影响 | done | HIGH（compliance） | HMRC 书面答复 | — | 2026-10-04 解决：HMRC 正式说明 8-10 之前提交的申请继续审，我们 7-08 提交，在范围内。FPH 回信 9-25 已发出，9-29 转 FPH 团队审。剩余风险移到 stg-010 |
| stg-008 | 让 PR #24 的埋点修复真正上线：staging 合并后还需 staging→main | proposed | LOW | production `never_fired` 中 schedule_requested / editorial_standards_viewed 消失 | PR #24 | 2026-09-23 新增。production 只从 main 构建（metrics `deployment.built_from_main`），本 agent 的 PR 都对 staging，合进 staging 不会改变线上。纯 owner 操作，agent 不合并不部署 |
| stg-009 | 探索会计师事务所渠道（小型事务所的多客户 MTD 工作台 / 合作页） | **paused（2026-12-07，3 批 60 封，0 点击、0 回复；M6 复盘后再评估，届时考虑换 Accountex 展会或 LinkedIn）** | MEDIUM | 先做 5 个会计师访谈或 1 个 /for-accountants 着陆页的等候名单数 | — | 2026-09-23 新增，PROPOSE-ONLY。依据：HMRC 统计 £50k+ 首批人群 75% 有会计师代理（owner 自己发的市场分析邮件引用）。方向性决策，且取决于 stg-007 结果，不自主实现。2026-10-05：owner 想做面向会计师事务所的功能，并要求找事务所邮箱做冷邮件外联（「给他们定制 MTD 报税流程」）。已整理 14 家（逐家在官网核实过邮箱，只收通用邮箱、不收个人邮箱，都是 Ltd/LLP 或有公司号）→ `outreach/uk-accountancy-firms-2026-10-05.csv`。14 封个性化草稿已存进 Gmail（2026-10-05），待 owner 检查后发送。agent 不发邮件，只起草。注意：邮件文案不能声称现在已能向 HMRC 提交或代理提交（审批中，且没有 agent 授权） |
| stg-010 | 修正营销页里与实际能力不符的声明（CT600 / final declaration / Self Assessment / landlord 申报） | done（staging，2026-11-16 PR #60；待上 production） | MEDIUM（不碰合规代码，但影响 HMRC 审批） | 公开页面不再声称代码里没有的提交能力；和给 HMRC 的产品声明一致 | — | 2026-10-04 新增，排 #1；2026-10-10 仍排 #1（Risk=MEDIUM，需 owner 授权，未实现）。HMRC readiness 标准要求 ToU「accurate representation」，被拒就要等 2027–28。已核实代码里没有 CT600 提交、final declaration 提交、property API 调用。2026-10-04 追加：production 申请表回答待核实（Vercel region 是否 UK、pen test 报告、「do not advertise」），privacy/trust 页「tokens stored encrypted」措辞，onboarding 页「never stored permanently」。涉及 `app/*-alternative/page.tsx`、`app/mtd-software/page.tsx`、`app/self-assessment-software/page.tsx`、/pricing 文案。和另一套系统的 SEO/alternative 页领域重叠，需要 owner 授权 |
| stg-011 | OAuth scope 列表补上 `write:self-assessment-assist`，sandbox 测试页显示修正 | verified | HIGH（HMRC 授权入口） | sandbox test 里 SA Assist Produce/Acknowledge 都 2xx | `agent/2026-10-04-fix-sandbox-api-test` / [PR #26](https://github.com/ysll2002/easytax/pull/26)（已合进 staging）→ [PR #27](https://github.com/ysll2002/easytax/pull/27) 已合进 main（owner 授权，2026-10-04 19:24 UTC）。2026-10-04 owner 重新授权后重跑：64/65，SA Assist Produce 200 / Acknowledge 204（Acknowledge 用的是 Produce 返回的真实 reportId，不是写死的备用值）。唯一失败是 VAT Submit 的预期错误 DUPLICATE_SUBMISSION | 2026-10-04 owner 明确要求「先把 sandbox api test 的问题修复好」后实现。改了 hmrc/page.tsx（加 scope）和 sandbox-test/page.tsx（跳过的调用显示成灰色、去掉重复的方法名、错误代码直接显示）。分支从 main 切出（staging 落后 main 33 个提交）。Produce 的 read 权限缺失要 owner 查 sandbox 应用的订阅；合并上线后要重新连接 HMRC |
| stg-012 | 新建 sandbox VAT 测试机构用户，让 VAT Submit Return 在 30 天内有一次成功调用 | proposed | LOW（owner 在 Developer Hub 操作） | VAT Submit Return 返回 201 | — | 2026-10-04 新增。VRN 308930751 的期间都已提交过，所以一直 DUPLICATE_SUBMISSION。sandbox 应用订阅了 Create Test User 1.0，用它新建 organisation 用户，拿新 VRN，在 Profile 填入后重跑。服务于 VAT FPH 审查（CMQAA-712） |
| stg-013 | 按 HMRC 要求用不同设备、不同用户各重测一轮；（可选）sandbox 测试遇到 429 自动重试 | proposed | HIGH（compliance：重试要改 `app/api/hmrc/sandbox-test/route.ts`） | FPH 团队收到多设备/多用户流量；单次运行 0 个 429 | — | 2026-10-10 新增。owner 先跑出 56/65（8 个 429），单标签页重跑后 **64/65**，证实是两轮同时在跑造成的限流，不是集成问题。owner 当天要求加重试，但改合规禁区文件的操作被权限检查拦下，没改。重试降为可选加固（只防多标签页同时跑）。主要剩余：多设备/多用户重测，只能 owner 亲自做 |
| stg-014 | 年终申报（BSAS / Losses / Calculation / final declaration）走 SDST 审批并上线 | **approved by HMRC（12-09，必选部分）；production 开关未开** | HIGH（HMRC 审批） | SDST 批准 + production 可提交 final declaration，**2027-04 前** | PR #62（调用日志） | 2026-11-16 owner 已回信 HMRC（用户 Paul）承诺 2027-04 前支持，Software Choices 列为 in development。2026-11-16 sandbox 证据已出、SDST 申请草稿已建（待 owner 发）。批准后：production 订阅 BSAS 7.0 / BISS 3.0 / Losses 6.0、去掉年终页 production 拦截和 sandbox 专用逻辑（PR #63–#66）。上线前公开页面不得宣称能做年终申报 | 2026-11-23：HMRC 2026-ULJ714 退回 9 个年终 API 订阅（测试不达标），差距见 `hmrc/2026-11-eoy-subscriptions/GAP-ANALYSIS.md`；2027-04 承诺有风险  2026-11-24：PR #74（staging）补齐 12 个 API 全部 108 个端点 + 房产 records + 代理/修改流程，待 owner 在 sandbox 订阅新版本并完整跑测，见 `hmrc/2026-11-eoy-subscriptions/TESTING-PLAN.md`。2026-12-07：Rekha 说只差 Losses PUT；用 sandbox 头 suspend-temporal-validations 拿到 204（PR #168），owner 当天回信。等 HMRC 批（M1） |
| stg-015 | 12 个月增长计划：2027-11 达到 MRR £10k（代理为主 + 个人） | superseded by stg-016（2026-11-26） | N/A | owner 拍板定价/域名/时间/广告预算 4 件事 | `agent/GROWTH_PLAN_2027.md` | 2026-11-23 owner 要求出推广计划。混合模型：35 家代理所 × £180 + 500 个人 × £7.5。第 0 阶段（12 月）：Stripe 真收款、文案改「可真实报税」、上 GOV.UK 软件列表、激活 44 个注册用户。等 owner 决定后再排进 Top 5 |
| stg-016 | 一年推广计划：2027-11 申报窗口 ≥1 万人通过 EasyTax 报税（5,000 代理客户 + 5,000 个人） | **approved（2026-11-26）** | N/A | owner 拍板第 11 节 5 件事 | `agent/GROWTH_PLAN_10K_FILERS.md` | 2026-11-25 owner 要求。核心：GOV.UK 查找器（已上架，条目只写自雇+季度更新）、代理所直销、多语言社区、截止日广告。前置：年终申报+房产审批、查找器链接加 utm、首次真实申报（2 月窗口）、扩容。和 stg-015 的收入目标通过「个人免费 + 代理按客户收费」合并 |
| stg-017 | 社交媒体开号：小红书、LinkedIn、TikTok、Facebook | approved | LOW | 4 周后：小红书收藏≥50、LinkedIn ≥2 家事务所主动联系、TikTok 单条≥1,000 播放、Facebook ≥5 个群答过问题；GA4 按 utm_source 分平台 | — | 2026-11-28 owner 要求。开号包 `marketing/social-media-kit.md`（简介、首批内容、HMRC 用语和身份透明规则、UTM）。开号要 owner 本人（手机/验证码）；agent 起草内容，owner 发。Facebook 重点在群组答疑，不发广告，先读群规 |
| stg-018 | 1 月首批真实申报准备（M3/M4） | in-progress（(b) 已开 [PR #193](https://github.com/ysll2002/mtdbuddy/pull/193)，12-09） | MEDIUM | 2-07 前 ≥5 笔真实申报 | — | 子任务：(a) staging 用 1-06 的场景走一遍累计季度更新（12-05 那次 bug 就是提前提交了还没结束的季度）；(b) 1-06 通知已连 HMRC 的用户「截至 1-05 的更新现在可以交了」，并提供一对一帮忙。现有 mtd-reminder 只在截止前 10–18 天发（约 1-20），太晚，考虑在窗口打开当天加一封；12-20 前出文案，给 owner 批；(c) 窗口期每天查 hmrc_api_log，有人卡住当天就联系 |
| stg-019 | Google 搜索广告测试（M5） | **rejected（2026-12-17）**：owner「我现在是免费让人报税，如果买广告买流量，怎么都算不平这个账」 | LOW | 每个首次申报成本 ≤ £40 | — | 12-31 前出方案 `marketing/google-ads-2027-01.md`：关键词、否定词、广告文案（只能说 HMRC recognised）、落地页、每日预算、止损。等 owner 开户（O-3） |
| stg-020 | GOV.UK finder 条目更新（M2） | blocked（等 M1） | LOW | 勾选报税表 / 房产后的 finder 结果里有我们；GA4 出现 utm_source=gov-finder | — | 现在用户只要勾「需要报税表」或「有房产收入」就会把我们筛掉。M1 批下来当天起草 |
| stg-021 | 关闭过期 PR：#21–#23（另一套系统，9 月）、#24/#25（9 月）、#73（旧改名分支，不要合） | proposed | LOW | open PR 列表只剩在用的 | — | 关之前每个留一句说明，以后要可以 reopen |
| stg-022 | 删掉 /onboarding 假页面（要求填 Gateway 账号密码） | **shipped（production）**：staging `99c7d91`（12-07）；owner 12-08 要求「staging 和 production 都去掉」，经 #170 发布，main `d31b0ee`，已同步回 staging（#171） | LOW（风险本身是合规 / 信任） | production `/onboarding` 308 到 `/dashboard`（12-08 已验证） | [PR #169](https://github.com/ysll2002/mtdbuddy/pull/169) → [#170](https://github.com/ysll2002/mtdbuddy/pull/170) | 分析日报报的 P1。页面是早期 mock：表单不发送任何数据，几秒后跳 dashboard；站内没有链接，但公开可访问，和 trust 页、HMRC 规定矛盾。staging 已验证 308 |
| stg-023 | 手机首页第一屏放主 CTA；副标题加 2027 年 £30k | proposed（PR 已开） | LOW | 上 production 后 7 天，手机 `home_hero_individual` 点击 > 0（现在 0） | `agent/2026-12-09-mobile-hero-cta` / [PR #192](https://github.com/ysll2002/mtdbuddy/pull/192) | 分析日报 12-09 P1+P2。12-08 Facebook 来的 5 个手机访客全部 0% 滚动 |
| stg-024 | 修季度提醒邮件从未发出（daily 用 ?secret= 调 mtd-reminder，后者只认 header → 401） | proposed（PR 已开） | MEDIUM（真发邮件） | production email_sends 出现 mtd-reminder:2026-Q3 行（~1-20） | `agent/2026-12-09-window-open-email` / [PR #193](https://github.com/ysll2002/mtdbuddy/pull/193) | 12-09 agent 发现：production email_sends 0 行。和 stg-018(b) 同一个 PR |
| stg-026 | 季度没结束时填的数字能保存（之前根本不保存，提示却说「现在就可以填」） | proposed（PR 已开） | MEDIUM（不碰 HMRC API；记录仍是数字链接来源） | 已授权 HMRC 的用户中有记录的：3/18 → 1-06 前 ≥8 | `agent/2026-12-10-quarter-save-early` / [PR #194](https://github.com/ysll2002/mtdbuddy/pull/194) | 分析日报 12-10 建议 ②：两个新用户都打开季度页但没填。查代码发现 notEnded 时没有任何保存路径。改成「先保存这些数字」按钮，记录日期用今天（API 不收未来日期）。复盘：1-06 看 monitoring.sql Q2 的 has_figures |
| stg-025 | HMRC 授权半途放弃的埋点（Connect 点击、回调成功/失败） | proposed | HIGH（动 HMRC 回调） | 卡在授权的 5 人能看到在哪一步失败 | — | 分析日报 12-08/12-09 P1。Vercel Hobby 日志只留 1 小时，只能靠埋点。要 sandbox 实测，排下一个 PR 额度 |
| stg-027 | 删号脚本 + 步骤：App / 网站删号请求 → 检查已申报季度（法律要求保留的部分）→ 删其余数据 → 给用户的确认邮件草稿 | proposed | MEDIUM（production 写入，每次执行仍要 owner 同意） | 一条命令出删除预览，确认后执行，30 天内完成 | — | 2026-12-16 第一次删号（owner 的测试号）是手动 SQL。App 上架前要有；顺带解决隐私政策「6 年 vs 30 天」（A-8） |
| stg-028 | 旧「年度调整」页去掉储蓄/分红/Gift Aid，只留业务调整（资本免税额、私人用途）；这些已由年终第 3 步的新表单（PR #207）负责 | **done 2027-01-01**（PR #306/#307）：旧页和接口删掉，自雇年终免税额改成年终页里的普通表单，sandbox 测通 | HIGH（HMRC 调用） | 旧页不再绕过 production 开关；Gift Aid 不再覆盖整个慈善提交 | — | 2026-12-16 发现：/api/hmrc/adjustments 无 productionAllows |
| stg-029 | 年终页并发刷新 token：目录 GET 和首批 HMRC 调用同时 refresh，偶发「HMRC token refresh failed」，刷新页面即好 | proposed | HIGH（HMRC auth 代码） | getValidToken 同一用户串行 / 复用进行中的刷新；sandbox 实测 | — | 2026-12-16 PR #207 测试时出现一次 |
| stg-030 | 报税成功页「推荐给朋友」卡片（个人端零成本获客） | shipped（production `ea495a0`，2026-12-17） | LOW | 1-06→2-07 窗口：after_filing 分享点击 ≥ 成功申报数的 10%；utm_source=friend 带来 ≥1 个注册 | `feat/share-after-filing` / [PR #210](https://github.com/ysll2002/mtdbuddy/pull/210)（已合 staging `07d8d4b`） | 2026-12-17 owner 选「Start with sharing」。季度/房产/VAT/最终申报成功页，只给个人。原生分享/WhatsApp/复制，7 种语言。链接只带 UTM。指标看 daily-metrics shares.by_tool_channel（tool=after_filing）+ register_completed 的 utm_source=friend。sandbox 实测房产 PUT 204 + share_copy 入库。要赶 1-06 前上 production |
| stg-031 | Individual Calculations v8 → v9（税款试算 + 最终申报） | approved（2026-12-21 HMRC 通知 v8 deprecated） | HIGH（HMRC 申报代码） | 2027-03-20 前 production 上 v9，sandbox 里 in-year 试算、intent-to-finalise、final-declaration 全部跑通 | — | 改 `lib/hmrc.ts`（triggerCalculation / getCalculation / submitFinalDeclaration，三处 `vnd.hmrc.8.0`）和 `lib/hmrc-eoy/catalog.json` 的 individual-calculations-api（4 个端点，重新从 9.0 的 OAS 生成），sandbox-test 路由也跟着改。先读 HMRC changelog 里 v8→v9 的差异（v9 新增 revenue amendment、post-finalisation amendment 等原因值），看结果解析要不要改。前提：O-17 拿到 9.0 权限。不在 01-29→02-08 冻结期做 |
| stg-032 | 允许在期末前最多 10 天提交季度更新（GOV.UK「up to 10 days before the end of the update period if you do not expect to record any further transactions」；HMRC OAS 里 property cumulative 有 EARLY_DATA_SUBMISSION_NOT_ACCEPTED「more than 10 days before end of period」） | 自雇已上 production `84bf2e6`（2026-12-22，PR #222）；房产待做 | HIGH（HMRC 申报代码：季度页 / 房产页的 notEnded、submit-quarter / submit-property-quarter 服务端拦截，PR #144） | 12-26 前 production 上线；sandbox 里 SE 和房产各提前提交一次拿到 2xx；提前提交时让用户确认「之后不会再有新收支」 | — | 改 `app/dashboard/individual/quarter/page.tsx`、`property-quarter/page.tsx`、`lib/period.ts` 的 periodHasEnded 判断，以及对应的 api/hmrc 服务端校验；7 种语言文案（notEndedOpens 等）。代理端同样处理。sandbox 可能不按真实日期校验，测不出时用 Test Scenario EARLY_DATA_SUBMISSION_NOT_ACCEPTED 验证错误处理。不在 01-29→02-08 冻结期 |
| stg-033 | 年终 CIS 扣税 + 合伙收入（Software Choices 上标 In development 的两项） | production `c85e86f`（PR #219/#220，2026-12-21，调用被开关挡着）；等 HMRC 订阅 | HIGH（HMRC 申报代码） | CIS 3.0 和 Partner Income 1.0 共 8 个端点 sandbox 全 2xx（证据 `hmrc/2026-12-cis-partner/`）；production 由 HMRC_PRODUCTION_EOY_APIS 挡着 | [PR #219](https://github.com/ysll2002/mtdbuddy/pull/219) | 下一步：12-22 已发申请，等 HMRC 加 CIS；Partner Income 1.0 HMRC 还没在 production 发布，发布后再申请。都批了：env 加 `cis-deductions-api`、`individuals-partner-income-api`，Software Choices 两项改 Ready now |
| stg-034 | Stripe 收款：代理所按客户订阅（Checkout + Customer Portal + webhook + 客户数同步） | approved（owner 12-21 定价 £3/客户/月，前 5 个免费） | HIGH（收钱） | staging 测试模式用测试卡跑通：开通、数量变化按比例、付款失败、取消；1-08 前 production 能收钱；向现有代理所发 30 天通知 | — | 方案 `agent/STRIPE_PLAN.md`。前提已齐（12-21）：测试 `STRIPE_SECRET_KEY` 在 Vercel Preview，sandbox 的 Stripe Tax active（地址 + UK 登记 + VAT 号）。上线清单：正式账户再设地址 / UK 登记 / VAT 号，建同 lookup_key 的正式价格，Production 放正式密钥和 webhook 密钥。对应实验 E-261221-08 |
| stg-035 | 打开 production 的 Individuals Pensions Income 2.0（国外养老金表单） | shipped（production 2026-12-22；owner 已请 Kelly 改成 Ready now） | HIGH（HMRC） | 2027-01-08 前 `HMRC_PRODUCTION_EOY_APIS` 含 `individuals-pensions-income-api`，当天 sandbox 重测通过 | — | 12-22 已做：sandbox 重测通过，env 已加，见 STATE。每日 agent 不用再做 |
| stg-036 | 核对第一个真实「提前提交」 | approved | 监控 | 提前交后 HMRC 义务变成 Fulfilled；如果仍是 Open，要在期末后提醒用户重交，并考虑先关掉入口 | — | 查 `sa_filings.early_submission_on is not null` + `hmrc_obligation_log`。12-26 起每天看 |
| stg-037 | Agent Authorisation v2 → v3（代理授权） | approved（HMRC 2026-12-22 通知；v2 不受影响，没有退役日期） | HIGH（HMRC，先 sandbox） | 6 个动作在 sandbox v3 全通过：建 / 列 / 查 / 取消请求、查关系、解除关系；再申请 production 3.0 | — | 2-08 冻结期后和 stg-031 一起做；如果有代理所要加海外客户就提前。只改 `lib/agent.ts`：① 创建：service 从数组改字符串，去掉 clientType / clientIdType，201 的 body 里取 invitationId；② 列表：从 `href` 取 id（现在读的是 `_links.self.href`），空列表是 200 []；③ 取消：DELETE 改 PATCH，无 body；④ 查关系：改 GET `/agents/{arn}/service/{service}/client/{clientId}/relationship`，看 `agentAuthorised`、`userAssigned`、`agentType`（mtdSignup = 还没注册 MTD，不能当成可以申报）；⑤ 解除：同一路径 DELETE，204。好处：knownFact 可填两位国家代码，海外客户能加（现在必须英国邮编，`app/api/agent/clients/route.ts` 校验也要改）。顺手核对 `Partialauth` 状态：现在落到「等客户」，v2 也有这个状态。scope 不变。注意 agent_api_log 的端点名和 URL 里会带客户 NINO / VRN，日志要遮掉 |
| stg-038 | VAT 数字从 CSV 导入（数字链接），替代手填 9 个格子 | 代码写好，草稿 PR #240，未合并（12-26）。差两步，都要 owner 在场：① 建一个有 VAT 的 sandbox 用户并在 HMRC 登录页授权，用导入的数字 POST 成功；② 用浏览器看页面 | HIGH（HMRC，先 sandbox） | 上传 CSV → 9 格自动填好 → sandbox POST 204；页面说明账在别的软件里时要用导入 | — | VAT Notice 700/22 第 3.2.1 节：手抄、复制粘贴不算数字链接。做完再恢复 O-21 和 VAT 推广 |
| stg-039 | 房产季度页加 CSV 上传（现在只能手填） | approved（12-28 发现；房东页之前写着可以上传，已改正） | MEDIUM（登录后的页面，要浏览器预览） | 房东上传 CSV → 按房产分类归好 → 数字自动填进季度页 | — | 复用 `CsvImport`，默认导入到 uk-property。手抄表格数字不算数字链接，所以表格用户现在用不了房产申报。要 owner 在对话里时预览再上 |
| stg-040 | 报税提交失败时马上发提醒到 hello@（只含错误码和时间） | approved（分析日报 12-28 建议） | HIGH（动 submit-quarter / submit-property-quarter，要 sandbox 测） | sandbox 里失败一次 → 收到提醒；提醒里没有个人信息 | — | 12-26 的失败过了 8 小时才发现 |
| stg-041 | 事务所替客户提交英国房产季度更新 | proposed（12-28）；等 M-5 的回信再定先后 | HIGH（HMRC 申报代码，先 sandbox） | sandbox 里事务所替有房产的客户提交成功，个人端不受影响 | — | 主动来信的事务所第一个问的就是出租房客户。现在 `submit-property-quarter` 直接拒绝 agent 账号；要接上 clientId、客户的房产 business ID、客户记录，以及季度页入口。海外房产季度更新也没有 |
| stg-042 | **P0** 一个人有多个自雇生意时分开报 | **done 12-29**，已上 production（PR #255/#256，`f191435`；保护 #252/#253）。等 Robert 用一次确认真实 HMRC 列表里有 TA 的全部生意 | HIGH（HMRC 申报代码，先 sandbox） | ① 先上保护：HMRC 列出 1 个以上自雇时拒绝提交并说明，什么都不发；② 每个生意各自的任务、记录、季度更新，提交前显示生意名称；③ sandbox 用两个生意各报一次，数字和 business ID 都对 | — | 现在 `resolveBusinessId` 只取第一个自雇并存下来；`quarterlyFigures` 把全部自雇记录加总；任务按日期去重，不看生意。Obligations 3.0 每组都带 businessId，被 `getObligations` 丢掉了。要加 `business_records.business_id`；代理端 `submitAsAgent` 同样的问题。production 0 笔申报，还没报错过 |
| stg-043 | 年终步骤支持多个自雇生意 | 待做，2027-04 前 | HIGH | 每个生意各自做年终调整，再一起出最终申报 | stg-042 | 现在遇到多个生意会停下并说明，不会报错数 |
| stg-044 | 多个生意的小缺口 | 待做 | 低（邮件）/ HIGH（App） | 窗口邮件按生意判断；App 提交时带 businessId | stg-042 | 现在报了其中一个生意的人不会再收到窗口邮件；手机 App 遇到多个生意会被拒绝（App 的 HMRC 功能在 production 本来就关着） |
| stg-048 | 公开 MCP server + /ai-assistants | **done 12-30**，已上 production（PR #273/#274） | LOW | 19 项检查三个环境都过 | — | 上架等 O-31；在 AI 里直接申报暂不做（HMRC 授权和用户税务数据风险大，两家目录规则也没写明） |
| stg-049 | 房东在期末前也能录数字、也能提前提交（E-270101-10，含 stg-032 的房产部分） | **done 01-01**，已上 production `5e71d6d`（PR #300/#301） | HIGH（submit-property-quarter） | sandbox：提前 204、期末后补交 204、正常提交 204、HMRC 说太早能处理、各种拒绝和记录锁定都对 | — | 剩：手机 App 的房产页没跟上（期末前不能存、不能提前交，也不能补交），App 申报在 production 打开前要做 |
| stg-050 | 年终工作区：税年没结束时，先提醒「这是年度数据，不是季度更新」再写 HMRC；同时记下 HMRC 的错误码 | 排队（01-01 分析日报 P1；要 sandbox 测 + owner 在场预览） | HIGH（eoy 写入路径） | sandbox PUT 一次成功一次 400，日志里有错误码 | — | `hmrcRequest` 记日志时没传错误码，所以 12-31 那 4 次 400 当时查不到原因。01-01 全站测试在 sandbox 复现：房产免税额和其他免税额 / 私人用途一起填，HMRC 就拒绝；表单现在会先说明（PR #306）。错误码从这个 PR 起已经在记。只剩「税年没结束的提醒」 |
| stg-051 | 全站把「final declaration」改成「tax return」 | 排队（HMRC 12-31 简报：面向客户的产品不再用「final declaration」；约 30 个公开页面和组件、几种语言） | MEDIUM | grep 为 0（HMRC 接口名和代码除外） | — | MCP 工具说明在 OpenAI 审核期间不能动，等结果出来再改。登录后的页面要预览 |
| stg-045 | 多个生意：HMRC 没给更新日期的生意，记录会被悄悄漏掉 | 排队（12-30 发现；要 owner 在场预览，动提交流程要 sandbox 测） | HIGH | 分记录和确认页写明「HMRC 没有要求这个生意提交，这里的记录不会发送」；确认页列出会被漏掉的记录 | stg-042 | 第一位申报用户的 2 条费用分到了没有更新日期的生意，合计为 0，这次数字没错 |
| stg-047 | 年终支持资本利得（Individuals Capital Gains Income 3.0） | **代码 done 12-30**，已上 production（PR #270/#271，`8ddff6b`），被权限开关挡着；申请信 12-30 已发，等 HMRC 批准 | HIGH（HMRC 申报代码，sandbox 9/9 通过） | 批准后加 env、改公开页面、通知用户 | HMRC | 普通表单只问主要住所减免；BADR、EIS 等走详细表单 |
| stg-046 | 提交成功后记一个统计事件，并在成功页写下一次更新的日期 | 排队（同上） | HIGH（submit-quarter） | sandbox 提交一次 → 有事件，不含金额 | — | 12-30 的成功只能从 sa_filings 看到 |
| stg-052 | 注册不验证邮箱：别人可以先用你的邮箱 + 自己的密码注册，你以后用 Google 登录会进同一个账号，对方的密码仍然有效，能看到你的税务数据 | **done 01-01**：owner 决定「所有的用户注册的时候都需要验证邮箱，否则的话无法进入系统」。PR #312/#313 上 production `8008482`。老账号不补验证（owner：「先不要」） | HIGH（登录代码） | 没验证过的邮箱第一次用 Google 登录时，旧密码和旧的登录状态都失效；正常注册流程不多一步 | — | 建议做法：加 `email_verified_at`（重置链接、Google 登录都算验证过），不加「先点邮件才能用」这一步，不影响注册率。登录状态是 JWT，要按签发时间作废，App 的 token 也一样，所以改动不小。数据库没有记录谁用 Google 登录过有密码的账号（55 个有密码），查不出有没有发生过 |
| stg-053 | 提醒邮件和「窗口开放」邮件最多只读 1,000 个用户 | 排队，用户到 800 人前做 | MEDIUM（群发邮件） | 1,000 人以上时都能收到 | — | `lib/window-open-email.ts`、`lib/mtd-reminder.ts` 改用 `lib/all-rows.ts`。现在 81 人，没有影响 |
| stg-054 | HMRC 限流：整个软件每秒最多 3 个请求，超了返回 429，用户会看到「HMRC 没有接受」，要自己再点一次 | **done 01-01**，已上 production `7418fd8`（PR #315/#316，补丁 #318/#319） | HIGH（`lib/hmrc.ts`，要 sandbox 测） | 429 时等 1–2 秒自动重试，最多 3 次；两个人同时提交都成功 | `agent/2027-01-01-hmrc-throttle` / [PR #315](https://github.com/ysll2002/mtdbuddy/pull/315) | 两层：① 每台服务器排队，1.2 秒内最多发 3 个请求，要等超过 10 秒就直接提示「HMRC 现在很忙」（日志 `QUEUE_FULL`）；② 还是 429 就等 1–2 秒重发，最多 3 次；其他错误和超时不重发。看多久撞一次：`hmrc_api_log` 里 `http_status=429`（到上线时 production 是 0 次）。**没包括**：事务所邀请客户、查授权的接口（`lib/agent.ts` 的 `agentApi`），以及第一次连接 HMRC 换令牌那一步（stg-056），不排队也不重试。经常撞到再联系 HMRC 谈提高额度 |
| stg-055 | 自雇季度页（网页，手机和电脑都有）：填完支出后，第一次点「核对并提交」可能没反应 | 代码写好，草稿 PR #322，等 owner 在场测（O-35）（01-01 测限流时发现；建议 1-06 开始有人报税前修，最晚 1-29 冻结前） | MEDIUM（只改显示，但在申报页上） | 填完任何一格支出，点按钮的上、中、下部，第一次都有反应（手机和电脑） | — | 刚填的那一格还在屏幕上时，点按钮的中部或下半部，第一次点击会丢，再点一次就好；点上沿没事，最后填的是营业额也没事。原因：选中支出格时会多出一行说明，点按钮的瞬间说明收起，按钮上移 28 像素，松开时指针已经不在按钮上。在 `app/dashboard/individual/quarter/page.tsx` 的 `onBlur={() => setHinted(…)}`；可以让说明一直占位，或失去焦点时不收起。房产页和 App 没有这种说明，不受影响。用 Chrome 测的（含模拟手机），没试真手机和 Safari |
| stg-056 | 第一次连接 HMRC、事务所登录 HMRC 时，换令牌那一步也要排队，撞到 429 自动重试 | 排队（01-01 核对 stg-054 时发现；和 stg-055 一起做，最晚 1-29 冻结前） | HIGH（HMRC 登录，要 sandbox 测） | 假 HMRC 先回 429 再回 200，用户直接连上；sandbox 真连一次成功 | — | `app/api/auth/callback/hmrc/route.ts` 和 `lib/agent-callback.ts` 还是直接 `fetch`。撞到 429 就回到连接页报错，用户要重新登录一次 HMRC。Production 至今 0 次 429，不急；人多起来先碰到的是新用户。改法：换成 `sendToHmrc('POST', '/oauth/token', …)`，再接住 `HmrcBusyError` |

## Owner 的长期禁区 / 已否决方向

（空 —— agent 每次被 owner 否掉一个方向时，把原因记在这里，以后不再重复推荐）

- **2026-12-18 放宽**：owner 把「用户数」单列为 3 个月目标，并给了 £5,000 总预算，可以花钱拉个人用户；每个渠道按 RUNBOOK v3 第 2.4 节的成本线管，每笔花费仍要 owner 在对话里点头。原条目如下：
  ~~**为免费个人用户买流量（搜索广告等付费获客）**（2026-12-17 owner）~~：个人永久免费，付费获客没有收入回收，账算不平。个人端只走零成本渠道（GOV.UK finder、社群答疑、口碑/推荐、AI 助手）。付费获客只在有收入的一端（代理按客户收费）或个人端定价改变后再谈。

- **连接银行 / Open Banking / Plaid / TrueLayer**（2026-11-14）：EasyTax 没有 AISP 牌照，不能连客户银行账户，也不能在任何页面、邮件、文案里宣称自动导入银行流水。替代方案是手动录入 + CSV 对账单导入（PR #36）。owner 拿到牌照或找到受监管的合作方之前不要再提。

- **申报页数字可以改，但不能脱离 records**（2026-11-15）：owner 要求季度申报页可上传 CSV、预填、每个数字可改；问过合规取舍后，owner 选「改动自动存成调整记录」。不要做「提交页随意改数字、不留记录」的方案（违反 MTD In-Year #6 数字链接要求，影响 HMRC 审批）。submit-quarter 已在服务端校验提交数字 = records 汇总（PR #52），不要去掉。2026-11-21 起已申报季度的记录被锁定（PR #68，API + 数据库触发器），更正放到当前季度，不要解锁或绕过。

- ✅ **Google Analytics 不写 cookie + 隐私政策改准**：2027-01-02 owner 同意后上线（#325、#326）。GA4 用 consent denied；owner 知道 GA 报表以后基本没数据，访问、注册、来源一律看 `analytics_events`。`client_storage: none` 在 GA4 无效（实测照写 cookie），别再试。
- **访问记录保留期和隐私政策不符**（01-02 发现）：第 3 条写访问 / 错误日志保留 90 天，production `analytics_events` 里有 1,110 条更早的，代码里没有清理。等 owner 决定：改写保留期，或定期清掉身份信息。不要自己删数据。

- **每日自动生成 SEO 文章 + 「N 天没发布」提醒邮件**（2026-12-01 owner 叫停）：每天发文章没有带来任何帮助（archive 47 天没发布、8 篇草稿积压，也没带来流量）。PR #100（基于 main）去掉 daily-article cron 和 review-alarm 邮件；已发布文章保留。不要再提议恢复每日文章或重开这封邮件；内容方向要做也只能是 owner 点名的单篇。

- ~~改名 MTD Buddy / mtdbuddy（2026-11-25 否决）~~ → **2026-11-27 owner 改主意，已批准**：品牌改为 MTD Buddy，域名 mtdbuddy.com（owner 持有，阿里云 HiChina 注册于 2026-11-24），Kelly Woods（HMRC）已同意、改好后通知她。Vercel 项目已于 2026-11-27 改名 `mtdbuddy`：先把 deploy.yml 改成按 ID 链接（PR #92），所以这次没出问题。旧分支 `claude/rebrand-mtdbuddy`（a72a00a）基于旧代码，不要合，在当前 staging 上重做。

## 说明：stg-001 —— 发现另一套自动化增长系统

2026-09-18 首次真实运行时发现，repo 里存在**另一套独立运作的自动化系统**（并非本 RUNBOOK
治理的 daily agent）：

- 直接对 `main` 分支开 PR（编号 #17–#23，`F1`–`F60` 内部编号），过去几天已合并 #17/#19/#20，
  当前 PR #23「Growth 2026-09-18 — the pipeline died on a quotation mark」仍 OPEN
  （<https://github.com/ysll2002/easytax/pull/23>），内容涵盖 editorial JSON 健壮性、
  SERP 标题/描述长度、RSS/llms.txt、SEO 审计。
- 今天 06:39 UTC 用 Gmail **`send_message`**（不是 `create_draft`）真的发出过一封日报邮件
  到 `lilin.gabriel@gmail.com`，标题「EasyTax 日报 2026-09-18：管线被一个引号搞死了」。
- 有自己的 cron（`app/api/cron/daily-article`、`app/api/cron/growth-snapshot`、
  `app/api/cron/mtd-reminder` 等）和自己的 `GROWTH_YYYY-MM-DD.md` 记录文件。

这套系统的护栏（push main、真发邮件）比本 agent 的护栏宽松得多。在 owner 明确分工之前，
本 agent 的 Top 5 **刻意避开** SEO/标题描述/editorial 内容生成/RSS 这些已经被那套系统覆盖的
方向，防止两边改同一批文件产生冲突。

- **Self Assessment 页加回「View my tax calculation」入口**（2026-12-05 owner 否决）：owner 把 Self Assessment 简化成只有 Upcoming / Done 加 filing history 按钮（PR #112–#117），records、计算、年终三张卡片都去掉了。之后被告知 production 用户因此找不到计算入口，owner 仍选「Leave it out」。计算页现在只能从年终页进入。不要主动提议加回，除非 HMRC 审核要求，或 owner 自己提出。
