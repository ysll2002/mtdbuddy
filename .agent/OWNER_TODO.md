# 需要 owner 做的事

> 由项目负责人（agent）维护，每天复盘时更新：新的加进来，做完的移到「已完成」。
> 你做完了，可以在这里打勾，也可以在对话里说一声。能验证的（比如邮件发没发）我会自己去查。
> 这个文件会镜像到 GitHub，所以不写用户的邮箱和全名。

## 现在要做（按优先级）

| # | 事 | 为什么 | 用时 | 截止 | 状态 |
|---|---|---|---|---|---|
| O-34 | ~~换掉 Play 审核用的登录账号~~ ✅ 01-01 20:31 UTC 已换成你的个人测试号并重新送审（你输密码，其余 agent 填） | 原来填的是事务所测试号，App 只让个人号登录 | — | — | done |
| O-35 | **一起测季度页的修复**：在对话里说「测季度页」。我开预览，在手机和电脑尺寸上各点一遍，再往 HMRC sandbox 交一次，然后上线 | 填完支出后第一次点「核对并提交」可能没反应（stg-055，草稿 PR #322）。1-06 起会有更多人来报 | 10 分钟 | 2027-01-05 | open |
| O-31 | ~~公开 Claude 目录里的 MTD Buddy~~ ✅ 12-31 已公开。剩 OpenAI：收到邮件转告 agent，通过后按 Publish | — | 1 分钟 | 收到 OpenAI 邮件时 | open |
| O-36 | **Google Ads：在 Google 的「Verify it's you」里验证身份**（01-02 起等）。验证完广告会提交；告诉 agent，agent 马上暂停广告，补否定关键词、起止日期（1-04 到 1-10）、关掉自动生成素材，1-04 开投 | | | | |
| O-33 | ~~回 Apple 的信~~ ✅ 01-02 09:50 UTC owner 已从 lin@ 发出（工单 103042429853，Sent 已核对）。owner 在信里补了：已有会员很可能是 TA 自己 Gmail 的那个 Apple ID。agent 每天查回信。**可以先自己试**：用那个 Apple ID 登录 developer.apple.com/account，看有没有 Finance Panda 的团队。**01-02 owner 登录看了**：那是个人会员（Individual，中国区，2017-07 到期），不是 Finance Panda 的公司会员，别续费。这个账号下没有别的团队。2019 年客服那封信只说「有 team account」，没提 Finance Panda（第一封回信里写错了）。**更正信已起草**（Gmail 草稿，同一封信下面），等 owner 从 lin@ 发。owner 说已发，但 01-02 核对时 Gmail 里还是草稿，要再确认。lin@ 登录后没有「完成报名 / 付款」的提示。01-08 还没回就请 owner 在 developer.apple.com/contact 申请回电 | iOS 上架卡在这里（A-2） | 3 分钟 | — | 等 Apple |
| O-32 | ~~批准给老用户发「条款更新」邮件~~ ✅ 12-31 已发 73 位，2027-01-14 起生效 | — | — | — | done |
| O-20 | 发 Reddit 帖子（你 12-21 已批准，内置浏览器进不了 Reddit）：全文 `marketing/reddit/2026-12-21-first-mtd-update.md` | 1 月窗口前讨论最多（E-261221-03） | 5 分钟 | 2027-01-05（最好 1-02 之后发） | open |
| O-27 | 核对 12-26 的 X 帖子和小红书笔记 6 发出去没有；小红书正文把「12 月 26 日起就能交」改成 12 月 27 日 | 12-26 当天 HMRC 拒收提前提交，帖子里的日期很可能是错的。12-28 的里程费帖子（X 10:00、小红书 11:00）也顺便看一眼 | 5 分钟 | 2026-12-28 | open |
| O-28 | 在手机上看一眼新页面的排版：01-02 的 /amend-self-assessment-return、/mtd-for-childminders、/tools/mtd-client-fee-calculator（下半页）、01-01 的 /hmrc-mtd-letter 和 /tools/mtd-client-letter（选中间那项）、12-31 的 /first-mtd-quarterly-update、12-30 的 /mtd-capital-gains、12-29 的 3 个、12-28 的 4 个和 /tools（链接在这几天的日报） | 无人值守时不能开浏览器，没人看过 | 5 分钟 | 2026-12-31 | open |
| O-30 | **重测 CIS 和合伙收入**：在对话里说「一起重测 CIS」。我开浏览器测，你在 HMRC sandbox 授权页点同意（如果登录过期） | HMRC 12-30 回信：查不到这两个 API 的测试记录，要重测后才加到 production | 10 分钟 | 2027-01-15 | done 12-30（agent 自己测完，不用 owner；剩 M-2 回信点头） |
| O-26 | **VAT 表格导入的 sandbox 测试**：在对话里说「一起测 VAT」。我建一个有 VAT 的 HMRC sandbox 测试用户，打开授权页，你登录并点同意，剩下的我测完再上线 | 代码写好了（PR #240），但现有测试账号没有 VAT 号，HMRC 拒绝了请求。上线后才能恢复 O-21 | 10 分钟 | 2027-01-08 | open |
| O-21 | **先别做（12-25 暂停）**：用 MTD Buddy 报你公司（Finance Panda Limited）的 VAT。我们的 VAT 页要手填数字，账在别的软件里时不符合 HMRC 的数字链接规定。等我做好表格导入（stg-038）再通知你。这一期 VAT 请照旧用你现在的软件报 | 上 HMRC 的 VAT 软件名单要先有一次真实 VAT 申报（E-261224-05） | 15 分钟 | 等 agent | paused |

## 打开收款 ✅ 2026-12-25 已打开（E-261221-08）

正式账户：价格、客户门户、webhook、英国 VAT 登记（Stripe Tax status = active）都设好；两个密钥在 Vercel Production；production 已重新部署。以后：收到第一笔真实付款时，agent 核对 webhook 有没有到、VAT 有没有算、发票上有没有公司 VAT 号。

## App 上架清单（iOS + Android，PR #199、#200）

> 🔑 **请备份 `~/.mtdbuddy-keys/` 整个文件夹**（安卓上传密钥 + 密码，存进你的密码管理器或加密 U 盘）。它不在 git 里，这台 Mac 坏了就没了。Play 开启 App 签名后丢了也能申请重置，但要走客服。

> App 代码、商店文案、隐私答卷、审核说明都备好了：`mobile/store/`（listing.md / privacy.md / review-notes.md）、`mobile/eas.json`、`mobile/app.json`。下面是**只有你能做**的步骤，按顺序。
> ⚠️ **别急着提交审核**：production 里 app 的 HMRC 功能还关着（`MOBILE_HMRC_ENABLED` 未设），要等 SDST 回复手机端 fraud header（`gov-client-public-port`，工单 2026-ZDU134）。现在提交，用户打开只会看到「请去 mtdbuddy.com 申报」，很可能被 Apple 按 4.2（功能太少）拒。账户可以先开，D-U-N-S 要等 1–2 周。

| # | 事 | 用时 / 费用 | 状态 |
|---|---|---|---|
| A-1 | ~~申请 D-U-N-S 号~~ ✅ 2026-12-13 已有：**225150509**（Finance Panda Ltd） | — | done |
| A-2 | 用公司名注册 Apple Developer Program（组织）。要 D-U-N-S，**你本人接受条款并付费**。公司名 Finance Panda Limited（以 D-U-N-S 登记为准），D-U-N-S 225150509，网站 mtdbuddy.com，联系邮箱用 lin@（公司域名） | 30 分钟，$99/年 | blocked（12-17：用 lin@ 再报名被撤回「Finance Panda Limited 已是会员」，12-13 同样被撤回过。时间线：12-13 15:42 第一次报名因姓名匹配制裁名单被暂停→传证件→21:40 Apple 发「可以完成报名」→21:43 又新开一次报名→被撤回。推断：第一次报名就是那个「已有会员」，还差最后一步付费。**下一步**：用 lin@ 的 Apple ID 打开 12-13 21:40 邮件里的「Complete your enrollment now」完成付费，不要再新开报名；不行就 developer.apple.com/contact 申请回电，报工单 103042429853（12-13 开的，至今没回）） **12-29 查邮件：owner 12-17 15:54 改用 EIGHT WOODS LTD 报名（D-U-N-S 233705380），Apple 回「已收到」，之后 12 天没有任何结果邮件，也没有撤回。**待 owner 决定用哪家公司上架：HMRC、Play、隐私政策上都是 Finance Panda Limited，用 Eight Woods 的话卖家名会对不上。**12-29 晚又查：工单 103042429853 仍无回信。改走电话**：developer.apple.com/contact 登录后申请回电（英国 周一至周五 08:00–17:00 GMT）。新线索：2019-06-26 owner 用旧 Apple ID 给 Finance Panda 要过 D-U-N-S，同日 Apple 客服（工单 100842604254）说「已有 team account、续费订单处理中」；所以「已有会员」可能是 2019 年的旧账号，也可能是 12-13 第一次报名，都未证实。打电话前先用 2019-09 新建的那个「+us」Apple ID 登录看有没有公司团队 |
| A-3 | ~~开 Play Console 组织账号~~ ✅ 12-13 开户，**12-15 注册完成**（owner 告知；账号 lin@，Account ID 7666539976805503700）。网站验证、trader 声明、身份审核都过了。组织账号**不受**个人账号「12 个测试者 × 14 天封闭测试」规则限制，可以直接走 production 轨道。**App 已建好**（12-15，Draft，包名 `com.mtdbuddy.app`，Play App ID 4973365369652044348）。下一步：商店信息、App content 问卷（数据安全、内容分级）和第一次上传 AAB | 已完成 | done |
| A-4 | 注册 / 登录 Expo 账号，在 `mobile/` 里运行 `npx eas-cli login` 和 `npx eas-cli init`（会把 projectId 写进 app.json，那个改动我来提交） | 10 分钟，免费 | open |
| A-5 | App Store Connect 新建 App：Bundle ID `com.mtdbuddy.app`，名称「MTD Buddy」，主语言 English (UK)。把 App ID（ascAppId）和 Team ID 告诉我，我填进 `eas.json` | 15 分钟 | open |
| A-6 | Play Console 建 service account 下载 JSON → `mobile/play-service-account.json`（不进 git）。**现在不是必须**：AAB 已经能在本机做好，第一次可以你在 Play Console 网页上手动上传 `~/Documents/EasyTax/builds/android/mtdbuddy-1.0.0-1.aab`。以后想让我自动上传再建 | 20 分钟 | optional |
| A-7 | 建一个审核专用的演示账号：production 上的个人账号，HMRC 已连接（审核员没法自己连 HMRC）。账号密码只填进 App Store Connect / Play 的审核信息里，别发给我。Play 里 01-01 已换成你的个人测试号（没连 HMRC，说明栏写了原因）。等 A-9 打开 HMRC 后，再换成连好 HMRC 的号，App Store 也用它 | 15 分钟 | open |
| A-8 | ~~修隐私政策~~ ✅ 12-16 上线 production（PR #203 → main `cf51ed2`；staging 由 #202 + #204 对齐）。保留期与删号一致、新增第 4 节列出处理方、**最低年龄改为 16**（owner 决定，隐私政策和服务条款都改了，和 Play 目标受众 16-17 + 18+ 一致）。已用 curl 核对线上 /privacy 和 /terms | — | done |
| A-9 | SDST 回复后，在 Vercel production 设 `MOBILE_HMRC_ENABLED=1`（会出现在 production 部署里，你明确说了我才动） | 2 分钟 | 等 SDST。**12-29 已起草补充材料邮件（Gmail 草稿，回复 ZDU134 那封），owner 当天已发**，每天查回信。写成「补 sandbox 证据」而不是催进度：HMRC 自动回执要求别发催进度的邮件 |
| A-10 | 构建并提交：`npx eas-cli build --profile production --platform all`，然后 `npx eas-cli submit --platform ios` / `--platform android`（Android 默认进 internal 轨道草稿）。**提交审核、接受条款这两步由你点** | 1 小时（大部分在等构建） | 等 A-1…A-9 |
| A-11 | ~~安卓模拟器测试~~ ✅ 12-13 本机装了安卓 SDK + 模拟器，登录 → 任务 → 季度申报 → HMRC sandbox 204 走通（PR #200）。**你可选做**：把 `~/Documents/EasyTax/builds/android/mtdbuddy-1.0.0-1.apk` 装到自己的安卓手机上看看（连的是 mtdbuddy.com，production 里 App 还不能申报，只能登录和看页面） | 10 分钟 | done |
| A-12 | ~~Play 商店信息~~ ✅ 12-15 填好并存草稿：简短说明、完整说明、512 图标、1024×500 宣传图、3 张手机截图（文件在 `~/Documents/EasyTax/builds/android/play-listing/`）。**剩下可选**：默认语言是 English (US)，想改 English (UK) 去 Store settings；提交前确认说明里「UK property」那句还成立（房产要等 HMRC 批 ULJ714） | — | done |
| A-13 | Play「App content」：12-15 **10/10 全部完成**（Actioned 页显示 10 项）。隐私政策、广告 No、广告 ID No、政府 No、健康 No、金融功能「无」、内容分级 PEGI 3 / Everyone（联系邮箱 hello@）、登录信息（01-01 从事务所号换成个人号，见 O-34）、目标受众 16-17 + 18+（owner 填的）、数据安全（已正式提交：姓名[可选]、邮箱、NI 号、财务数字、设备 ID；后三项声明与 HMRC 共享）。以后 app 收集的数据有变化要回来改数据安全 | — | done |
| A-14 | Play 内部测试：12-15 已上传 `mtdbuddy-1.0.0-1.aab`（versionCode 1 / 1.0.0，API 24+，target 36，上传密钥 Finance Panda Limited 签名），release「1.0.0 (1) – first internal test」+ en-US 说明，**存为草稿未发布**。唯一警告：没设测试者。**你要做**：① 告诉我测试者邮箱（Google 账号，最多 100 个），我建名单；② 在 Releases Review 页点「Save and publish」（内部测试不用 Google 审核，几分钟可用）。这个 AAB 的上传密钥现在已绑定，**务必备份 `~/.mtdbuddy-keys/`** | 5 分钟 | 等 owner |
| A-15 | ✅ **Google 审核 12-16 已通过**（12-29 在 Play Console 看到：Alpha「1.0.0 (1) – closed test」12-16 19:52 起对测试者开放，没有待审改动）。封闭测试名单「MTD Buddy team」1 人。**剩下**：① ✅ 新版 1.2.0 (3) 01-01 20:40 UTC 已通过，对测试者开放；② owner 没有安卓手机（01-01 说的），不用装；agent 已在模拟器里测过注册、验证码、登录。改成：owner 在 mtdbuddy.com/login 用测试号 + 填进 Play 的密码登录一次，确认密码没输错 ✅ 01-01 完成（21:12 UTC 登录成功，owner 确认是同一个密码）；③ SDST 回复 → 开 `MOBILE_HMRC_ENABLED`（A-9）→ 再推到 production | 10 分钟 | 等 owner |


## 需要你决定

| # | 问题 | 我的推荐 | 截止 |
|---|---|---|---|
| D-7 | 条款第 8 节要不要改成「个人永久免费，事务所第 6 个客户起 £3/客户/月 + VAT」？现在写着「没有付费版、不收卡」，和定价页、已打开的收款矛盾 | **改。**真实事务所是 0 家，没有老客户要等 30 天，新注册的从上线那天起适用。文字在 `marketing/legal/2027-01-01-terms-section-8.md`，你回「批准 D-7」我当天上线 | 2027-01-08 |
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

- **HMRC ULJ714**：必选的 BSAS / Losses / Tax Liability Adjustments 12-09 已加；房产等 7 个非必选 API 12-22 已全部加上。12-22 17:47 UTC 又申请了 Individual Calculations 9.0 和 CIS Deductions 3.0。**12-30 回复：Calculations 9.0 已加；CIS 3.0 和 Partner Income 1.0 要重测；同日已重测，8 个接口全成功，回信草稿 M-2 等点头。**Software Choices 条目不用再写信：Kelly 确认 2027-01-08（周五下午）把 Private pension income 改成 Ready now，到时核对页面。

## 已完成
- 2027-01-01 D-8 已定：01-01 之前注册的老账号先不补验证邮箱（owner：「先不要」）。申报季结束（2-08）前不再问。
- 2027-01-01 M-1 到 M-5 已发：owner 10:57–10:58 UTC 从 lin@ 发出（Sent 已核对）。agent 每天查回信。
- 2026-12-28 M-5 至 M-7、O-29 关闭：owner 说这三位之前已经联系过，agent 不用管，不再提醒、不再写信。
- 2026-12-26 O-15 完成：改成 Auto 后，12-25 和 12-26 两次定时运行都没有停在批准上。
- 2026-12-25 O-17 完成：owner 登录后，agent 给 sandbox 应用订阅了 Individual Calculations 9.0，重新加载后仍在；8.0 也还订阅着。
- 2026-12-25 O-24 完成：owner 提交了 LandlordZONE 联系表单（M-1）。回信会到 lin@，agent 每天查；对方要稿的话两天内写好 700 字。
- 2026-12-25 O-25 完成：owner 拖图，小红书笔记 7 已定时 12-28 11:00（英国时间）。
- 2026-12-25 核对：O-5（小红书笔记 4）早在 12-08 就发了，从待办里删掉。
- 2026-12-25 O-16 完成：Stripe 正式收款已打开。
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
