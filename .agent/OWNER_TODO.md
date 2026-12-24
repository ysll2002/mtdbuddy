# 需要 owner 做的事

> 由项目负责人（agent）维护，每天复盘时更新：新的加进来，做完的移到「已完成」。
> 你做完了，可以在这里打勾，也可以在对话里说一声。能验证的（比如邮件发没发）我会自己去查。
> 这个文件会镜像到 GitHub，所以不写用户的邮箱和全名。

## 现在要做（按优先级）

| # | 事 | 为什么 | 用时 | 截止 | 状态 |
|---|---|---|---|---|---|
| O-15 | **让定时任务「MTD Buddy 增长 agent · 每日实验」能无人值守运行**：在 Claude 桌面 App 打开这个定时任务的页面 → 点 **Run now**，跑的过程中弹出的每个工具批准都点允许（批准会存在任务上，以后自动生效）。还卡的话，在同一页面 Edit 里把权限模式改成 **Auto** | 12-13 到 12-18 每天的定时运行都卡在「等待批准」（Supabase 查询 / Bash），约 48 分钟后被停掉，**等于这几天 agent 没干完活**。12-21：08:40 那次中途停了，13:40 那次跑完并上了 production。新的增长 agent 要自己合代码、上 production，卡在批准上就一步也走不动。注意：这次运行会把 PR #192、#193、#194 发到 production | 第一次约 15 分钟（跟着点允许） | **今天** | open |
| O-16 | **开 Stripe 账号**（用 Finance Panda Limited，你本人接受条款），然后把密钥放进 Vercel 项目 `mtdbuddy` 的环境变量：测试密钥 `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` 放 Preview（staging），正式密钥放 Production。密钥别发给我、别贴进对话 | 收入目标的前提是能收钱，现在网站上没有任何收款功能。计划线要求 1-08 能在 production 收钱；收款代码我先用测试模式在 staging 做好 | 30 分钟 | 2027-01-05 | in progress（12-21：测试 `STRIPE_SECRET_KEY` 已在 Vercel Preview（agent 核对过变量名）。**12-24 测试付款全流程走通**。剩下只有正式环境，见下面「打开收款」清单） |
| O-20 | 发 Reddit 帖子（你 12-21 已批准，内置浏览器进不了 Reddit）：全文 `marketing/reddit/2026-12-21-first-mtd-update.md` | 1 月窗口前讨论最多（E-261221-03） | 5 分钟 | 2026-12-28 | open |
| O-5 | 发小红书笔记 4「错过前两次MTD季度更新？先别慌」：图在 `marketing/xiaohongshu/note4/`（01–05 按顺序上传），标题和正文在 `marketing/xiaohongshu/captions.md` 最后一节 | 正好回答用户最常见的焦虑，1 月窗口前把搜索流量接住 | 5 分钟 | 12-10 | open |
| O-21 | **用 MTD Buddy 报你公司（Finance Panda Limited）自己的下一期 VAT**，报完告诉我。先看这一期到没到期，数字按公司真实账目填 | HMRC 的 VAT 软件名单有 474 款软件，没有我们。上榜条件是先有一次真实 VAT 申报，14 天内把 VRN 报给 HMRC；邮件我来起草（E-261224-05） | 15 分钟 | 下一期 VAT 截止前 | open |
| O-17 | 在 Developer Hub 给 **sandbox** 应用也订阅 Individual Calculations (MTD) 9.0 | HMRC 12-15 通知 8.0 进入 deprecated（还能用，之后会退役）。我们的税款试算和最终申报都在用 8.0；2026-27 最终申报 4-06 开放，必须在那之前换到 9.0 并在 sandbox 测通，所以要先有 9.0 的权限 | 3 分钟 | 2027-01-10 | open |

## 打开收款（1-08 前，E-261221-08）

按顺序做。密钥不要贴进对话。

1. Stripe 切到正式账户（右上角关掉测试 / sandbox），完成账户激活：公司信息、收款银行账户、身份验证。
2. Tax 里填公司地址，加英国 VAT 登记；发票设置里加公司 VAT 号。（和测试账户一样）
3. 建商品「MTD Buddy for accounting firms」，税类选 SaaS business use。价格：GBP、按月、graduated，1–5 个 £0，第 6 个起 £3，不含税，**lookup key 填 `firm_per_client_monthly_v1`**（代码靠它找价格）。
4. Settings → Billing → Customer portal：允许换卡、看发票、到期取消；**关掉「暂停」和「改数量」**。
5. Developers → Webhooks 加 `https://mtdbuddy.com/api/stripe/webhook`，事件：checkout.session.completed、customer.subscription.created / updated / deleted、invoice.paid、invoice.payment_failed。
6. Vercel → mtdbuddy → Environment Variables，只选 **Production**：`STRIPE_SECRET_KEY`、`STRIPE_WEBHOOK_SECRET`。
7. 说一声，我重新部署并核对。之后事务所到第 5 个客户就会看到「设置付款」。

## App 上架清单（iOS + Android，PR #199、#200）

> 🔑 **请备份 `~/.mtdbuddy-keys/` 整个文件夹**（安卓上传密钥 + 密码，存进你的密码管理器或加密 U 盘）。它不在 git 里，这台 Mac 坏了就没了。Play 开启 App 签名后丢了也能申请重置，但要走客服。

> App 代码、商店文案、隐私答卷、审核说明都备好了：`mobile/store/`（listing.md / privacy.md / review-notes.md）、`mobile/eas.json`、`mobile/app.json`。下面是**只有你能做**的步骤，按顺序。
> ⚠️ **别急着提交审核**：production 里 app 的 HMRC 功能还关着（`MOBILE_HMRC_ENABLED` 未设），要等 SDST 回复手机端 fraud header（`gov-client-public-port`，工单 2026-ZDU134）。现在提交，用户打开只会看到「请去 mtdbuddy.com 申报」，很可能被 Apple 按 4.2（功能太少）拒。账户可以先开，D-U-N-S 要等 1–2 周。

| # | 事 | 用时 / 费用 | 状态 |
|---|---|---|---|
| A-1 | ~~申请 D-U-N-S 号~~ ✅ 2026-12-13 已有：**225150509**（Finance Panda Ltd） | — | done |
| A-2 | 用公司名注册 Apple Developer Program（组织）。要 D-U-N-S，**你本人接受条款并付费**。公司名 Finance Panda Limited（以 D-U-N-S 登记为准），D-U-N-S 225150509，网站 mtdbuddy.com，联系邮箱用 lin@（公司域名） | 30 分钟，$99/年 | blocked（12-17：用 lin@ 再报名被撤回「Finance Panda Limited 已是会员」，12-13 同样被撤回过。时间线：12-13 15:42 第一次报名因姓名匹配制裁名单被暂停→传证件→21:40 Apple 发「可以完成报名」→21:43 又新开一次报名→被撤回。推断：第一次报名就是那个「已有会员」，还差最后一步付费。**下一步**：用 lin@ 的 Apple ID 打开 12-13 21:40 邮件里的「Complete your enrollment now」完成付费，不要再新开报名；不行就 developer.apple.com/contact 申请回电，报工单 103042429853（12-13 开的，至今没回）） |
| A-3 | ~~开 Play Console 组织账号~~ ✅ 12-13 开户，**12-15 注册完成**（owner 告知；账号 lin@，Account ID 7666539976805503700）。网站验证、trader 声明、身份审核都过了。组织账号**不受**个人账号「12 个测试者 × 14 天封闭测试」规则限制，可以直接走 production 轨道。**App 已建好**（12-15，Draft，包名 `com.mtdbuddy.app`，Play App ID 4973365369652044348）。下一步：商店信息、App content 问卷（数据安全、内容分级）和第一次上传 AAB | 已完成 | done |
| A-4 | 注册 / 登录 Expo 账号，在 `mobile/` 里运行 `npx eas-cli login` 和 `npx eas-cli init`（会把 projectId 写进 app.json，那个改动我来提交） | 10 分钟，免费 | open |
| A-5 | App Store Connect 新建 App：Bundle ID `com.mtdbuddy.app`，名称「MTD Buddy」，主语言 English (UK)。把 App ID（ascAppId）和 Team ID 告诉我，我填进 `eas.json` | 15 分钟 | open |
| A-6 | Play Console 建 service account 下载 JSON → `mobile/play-service-account.json`（不进 git）。**现在不是必须**：AAB 已经能在本机做好，第一次可以你在 Play Console 网页上手动上传 `~/Documents/EasyTax/builds/android/mtdbuddy-1.0.0-1.aab`。以后想让我自动上传再建 | 20 分钟 | optional |
| A-7 | 建一个审核专用的演示账号：production 上的个人账号，HMRC 已连接（审核员没法自己连 HMRC）。账号密码只填进 App Store Connect / Play 的审核信息里，别发给我 | 15 分钟 | open |
| A-8 | ~~修隐私政策~~ ✅ 12-16 上线 production（PR #203 → main `cf51ed2`；staging 由 #202 + #204 对齐）。保留期与删号一致、新增第 4 节列出处理方、**最低年龄改为 16**（owner 决定，隐私政策和服务条款都改了，和 Play 目标受众 16-17 + 18+ 一致）。已用 curl 核对线上 /privacy 和 /terms | — | done |
| A-9 | SDST 回复后，在 Vercel production 设 `MOBILE_HMRC_ENABLED=1`（会出现在 production 部署里，你明确说了我才动） | 2 分钟 | 等 SDST |
| A-10 | 构建并提交：`npx eas-cli build --profile production --platform all`，然后 `npx eas-cli submit --platform ios` / `--platform android`（Android 默认进 internal 轨道草稿）。**提交审核、接受条款这两步由你点** | 1 小时（大部分在等构建） | 等 A-1…A-9 |
| A-11 | ~~安卓模拟器测试~~ ✅ 12-13 本机装了安卓 SDK + 模拟器，登录 → 任务 → 季度申报 → HMRC sandbox 204 走通（PR #200）。**你可选做**：把 `~/Documents/EasyTax/builds/android/mtdbuddy-1.0.0-1.apk` 装到自己的安卓手机上看看（连的是 mtdbuddy.com，production 里 App 还不能申报，只能登录和看页面） | 10 分钟 | done |
| A-12 | ~~Play 商店信息~~ ✅ 12-15 填好并存草稿：简短说明、完整说明、512 图标、1024×500 宣传图、3 张手机截图（文件在 `~/Documents/EasyTax/builds/android/play-listing/`）。**剩下可选**：默认语言是 English (US)，想改 English (UK) 去 Store settings；提交前确认说明里「UK property」那句还成立（房产要等 HMRC 批 ULJ714） | — | done |
| A-13 | Play「App content」：12-15 **10/10 全部完成**（Actioned 页显示 10 项）。隐私政策、广告 No、广告 ID No、政府 No、健康 No、金融功能「无」、内容分级 PEGI 3 / Everyone（联系邮箱 hello@）、登录信息（owner 填了演示账号）、目标受众 16-17 + 18+（owner 填的）、数据安全（已正式提交：姓名[可选]、邮箱、NI 号、财务数字、设备 ID；后三项声明与 HMRC 共享）。以后 app 收集的数据有变化要回来改数据安全 | — | done |
| A-14 | Play 内部测试：12-15 已上传 `mtdbuddy-1.0.0-1.aab`（versionCode 1 / 1.0.0，API 24+，target 36，上传密钥 Finance Panda Limited 签名），release「1.0.0 (1) – first internal test」+ en-US 说明，**存为草稿未发布**。唯一警告：没设测试者。**你要做**：① 告诉我测试者邮箱（Google 账号，最多 100 个），我建名单；② 在 Releases Review 页点「Save and publish」（内部测试不用 Google 审核，几分钟可用）。这个 AAB 的上传密钥现在已绑定，**务必备份 `~/.mtdbuddy-keys/`** | 5 分钟 | 等 owner |
| A-15 | 公开上架，走「封闭测试先过审」。**12-16 owner 已提交，Google 审核中**（Publishing overview「Changes in review」：Alpha「1.0.0 (1) – closed test」+ production 国家 UK + 商店信息和 App content；没有 production release，过审不会公开）。新 App 一般几天到一周。过审后：① 你从 Play 装 Alpha 版试；② SDST 回了 → 开 `MOBILE_HMRC_ENABLED`（A-9）→ 开 managed publishing → 把 Alpha 版本推到 production。审核要是被拒，把邮件转给我 | — | 等 Google |


## 需要你决定

| # | 问题 | 我的推荐 | 截止 |
|---|---|---|---|
| D-3 | production 现在要不要打开年终功能？HMRC 12-09 已把 BSAS、Losses、Tax Liability Adjustments 加到 production。要开得改 Vercel 的 `HMRC_PRODUCTION_EOY_APIS`，加上这三个 key 和 `year-end` | **先不开，2027-03 再开。**2026-27 税年 4 月 6 日才结束，现在开了用户也提交不了，只会看到 HMRC 报错。3 月我先做 staging 演练，再请你改变量，并在 production 冒烟一遍。另外：12-10 已查清，因为这个变量 12-06 起非空，production 年终页显示的是「最终申报暂不可用」说明 + 其他收入表单，里面的调用全部被挡住，不会发到 HMRC。不算故障，3 月打开时我顺手把判断改成只看年终 API | 12-20 |
| D-2 | 2 月之前还请波兰语、罗马尼亚语兼职吗？（11-26 决定过先请） | **先不请，推迟到 2-15 复盘之后。**界面现在没有这两种语言，请来的人没东西可推；1 月最该花钱的地方是申报截止前的搜索广告。这 £1,300 先留着不动 | 12-14 |

## 低优先级（有空再做）

| # | 事 | 用时 |
|---|---|---|
| L-1 | Gmail 里还有一封 11-16 的 Bulk Data File List（RTI609）申请草稿没发（带附件，回给 SDST）。发出去，或者删掉 | 2 分钟 |
| L-2 | 确认 11-27 改名清单里这三件做了没有：Search Console 的 Change of address、GA4 数据流网址改成新域名、注册 mtdbuddy.co.uk | 10 分钟 |
| L-3 | 以后在群里 / 社媒发链接时带 UTM：`?utm_source=facebook&utm_medium=community&utm_campaign=<群名>`，并尽量发针对性页面（如 /hmrc-signed-me-up-for-mtd）而不是首页。12-08 那次 Facebook 分享来了 5 人，但分不出是哪个群 | 0 分钟（习惯） |
| L-5 | 确认 Bing Webmaster Tools 已验证 mtdbuddy.com 并提交了 sitemap。ChatGPT 搜索用的是 Bing 的索引，12-09 第一个来自 ChatGPT 的注册 43 秒就完成了 | 5 分钟 |
| L-4 | 给云端分析 agent 一个 staging 测试账号和 Vercel Protection Bypass 密钥（用安全方式，别写进邮件），它才能测登录后和写入流程。Vercel 升 Pro 看 24h 日志：**我不建议**，HMRC 授权埋点我会补 | 10 分钟 |

## 在等别人（不用你做，我盯着）

- **SDST 年中加入义务确认**（12-08 已发，等回复）：回复如与首页卡片说法不一致，立刻改文案（`dashboard.tasks.nextIncludesEarlier`、`quarter.includesEarlier`）。

- **HMRC ULJ714**：必选的 BSAS / Losses / Tax Liability Adjustments 12-09 已加；房产等 7 个非必选 API 12-22 已全部加上。12-22 17:47 UTC 又申请了 Individual Calculations 9.0 和 CIS Deductions 3.0，等回复。Software Choices 条目不用再写信：Kelly 确认 2027-01-08（周五下午）把 Private pension income 改成 Ready now，到时核对页面。

## 已完成
- 2026-12-24 O-22 完成：owner 登录 Vercel，并用测试卡走完付款。
- 2026-12-24 O-23 完成：X 和小红书已登录，两个帖子都定时到 12-26。
- 2026-12-24 M-1、M-2、M-3 已批准并由 agent 发出（startups.co.uk、ICB、IAB），agent 每天查回信。IAB 回信愿意的话，1 月要讲 30 分钟。
- 2026-12-24 O-18 不用做了：分析日报 12-23 起恢复。
- 2026-12-22 M-1 已发：owner 19:41 UTC 从 lin@ 发给 12-21 卡在 HMRC 报错的用户（已在 Sent 里核对）。agent 每天查有没有回信、有没有重新连上，到 12-29 为止。
- 2026-12-22 D-4 已定：可以试个人付费附加项，所有申报永远免费；先只测意向，真收钱前再问你一次。
- 2026-12-21 O-7 已发：问 SDST 提前 10 天提交和补交旧期（工单 2026-GHG263，等回复）。
- 2026-12-22 HMRC 批了 Individuals Pensions Income 2.0（O-14 的结果）。
- 2026-12-21 O-19 完成（sandbox）：公司地址、英国 VAT 登记（agent 用接口设）、发票 VAT 号 GB350799667（owner 在后台加）。上线前正式账户要再设一遍，记在 stg-034 上线清单里。
- 2026-12-21 D-5 已定：代理所第 6 个已授权客户起 £3/客户/月；D-6 已答：公司有 VAT 登记，£3 不含 VAT。

- 2026-12-22 O-17 ① 已发（owner 点头，agent 发出，17:47 UTC）：申请 production 加 Calculations 9.0 + CIS 3.0。
- 2026-12-22 O-14 完成：HMRC 已加 Individuals Pensions Income 2.0，国外养老金表单已在 production 开放。

- 2026-12-18 O-7（PR #193）、O-8（PR #192）、O-10（PR #194）不再需要你审：v3 起增长 agent 自己合并上线（实验台账 E-261218-Q1…Q3）。D-1 作废：v3 起 agent 可以合 staging 和 main。

| O-11 | 发小红书笔记 5「英国MTD报税时间表📅一篇记全」：图在 `marketing/xiaohongshu/note5/`（01–06 按顺序上传），标题和正文在 `marketing/xiaohongshu/captions.md` 最后一节。图和正文都没有网址 | owner 12-13 要求；1 月 31 日、2 月 7 日两个截止日前，接住「MTD 什么时候交」的搜索 | 5 分钟 | 12-16 | done（12-13 agent 在 owner 的浏览器里代发，owner 拖图） |
- 2026-12-15 Google Play 开发者账号注册完成（A-3）✅ 下一步在 Play Console「Create app」
- 2026-12-13 Play Console 组织账号已开（A-3 前半），等身份 / 网站 / trader 验证
- 2026-12-13 D-U-N-S 号 225150509（A-1）✅ 下一步 A-2 Apple、A-3 Play 都可以开了

- 2026-12-10 回 HMRC ULJ714（Jacob），确认 7 个非必选 API（O-9）✅ 等 HMRC 加订阅

- 2026-12-08 Zoho 邮件转发到 Gmail（O-1）✅ lin@ 收的用户回信已出现在 Gmail
- 2026-12-08 发出 SDST「年中加入用户的义务」询问（O-4）✅ 等回复
- 2026-12-08 回用户 Vance（O-6）✅

- 2026-12-08 授权 Vercel 团队（O-2）✅ 本地已验证能读部署记录和 7 天报错汇总；云端日报 12-09 是否不再 403 待确认。注意：Hobby 计划逐条运行日志只保留 1 小时，事后查单个用户请求查不到

- 2026-12-08 批准删掉 production 上的 `/onboarding` 假页面（PR #169，经 #170 发布，`d31b0ee`）✅
- 2026-12-07 回 HMRC ULJ714（Rekha），附上 Losses PUT 204 的证据 ✅
- 2026-12-07 回用户 Paul（累计季度、Final Declaration）✅
- 2026-12-07 回联系表单用户 Vance ✅
