# 需要 owner 做的事

> 由项目负责人（agent）维护，每天复盘时更新：新的加进来，做完的移到「已完成」。
> 你做完了，可以在这里打勾，也可以在对话里说一声。能验证的（比如邮件发没发）我会自己去查。
> 这个文件会镜像到 GitHub，所以不写用户的邮箱和全名。

## 现在要做（按优先级）

| # | 事 | 为什么 | 用时 | 截止 | 状态 |
|---|---|---|---|---|---|
| O-7 | 审并合 [PR #193](https://github.com/ysll2002/mtdbuddy/pull/193) 进 staging，再发 production：修好从未发出的季度提醒 + 1 月 6 日「现在可以提交了」邮件。**合进 main 就等于批准邮件文案**（文案全文在 PR 描述里） | 提醒邮件 8 月、11 月都没发出去（bug）；1-06 是大多数用户第一次能交的日子，M4 要 2-07 前 ≥5 笔真实申报 | 10 分钟 | 2026-12-31（最晚 1-05 前上 production） | open |
| O-8 | 审并合 [PR #192](https://github.com/ysll2002/mtdbuddy/pull/192)：手机首页第一屏就能看到「For individuals」按钮，副标题加 2027 年 £30k | 12-08 Facebook 来的 5 个手机访客全部 0% 滚动就走了 | 5 分钟 | 12-12 | open |
| O-10 | 审并合 [PR #194](https://github.com/ysll2002/mtdbuddy/pull/194)：季度还没结束时，用户填的数字现在能「先保存」。之前填了也不保存，离开页面就没了，可 dashboard 上写着「现在就可以填数字」 | 18 个已授权用户只有 3 个有数字；1-06 能直接提交的人越多，M4 越稳。可以和 #193 一起发 production | 10 分钟 | 12-20 | open |
| O-5 | 发小红书笔记 4「错过前两次MTD季度更新？先别慌」：图在 `marketing/xiaohongshu/note4/`（01–05 按顺序上传），标题和正文在 `marketing/xiaohongshu/captions.md` 最后一节 | 正好回答用户最常见的焦虑，1 月窗口前把搜索流量接住 | 5 分钟 | 12-10 | open |
| O-7 | 发出 Gmail 草稿：SDST 追问（在 12-08「mid-year」邮件串里，已起草好）——自雇累计更新能否在期末前 10 天提前报；一次较晚的累计更新能否关闭之前漏报的期 | 如果能提前 10 天，年中加入的用户 12-26 就能报，不用等 1-06；第二问决定逾期用户要报一次还是两次 | 2 分钟 | 12-11 | open |
| O-3 | 开 Google Ads 账户并绑卡，然后把账户 ID 告诉我 | M5 搜索广告测试：1-20 → 2-07 投放，预算 £2,500（在已批的 £5k 测试预算内）。关键词、广告文案、落地页、止损规则都由我准备，你只需要开户、付钱 | 20 分钟 | 2027-01-10 | open |

## 需要你决定

| # | 问题 | 我的推荐 | 截止 |
|---|---|---|---|
| D-1 | 定时运行的我，能不能把自己的 PR 直接合进 staging？现在只有你开的对话里能合，定时运行只能开 PR 等你合 | **可以，只限 staging。**staging 是测试环境，合错了可以再修；main 和 production 仍然每次都等你说 | 12-10 |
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

- **HMRC ULJ714**：必选的 BSAS / Losses / Tax Liability Adjustments 12-09 已加；房产等 7 个非必选 API 你 12-10 已回信确认，等 HMRC 加。加完之后，我起草给 用户 Paul 的邮件，更新 GOV.UK finder 条目（加报税表、英国 / 海外房产、VAT 和 utm 链接），到时候由你发。

## 已完成

- 2026-12-10 回 HMRC ULJ714（Jacob），确认 7 个非必选 API（O-9）✅ 等 HMRC 加订阅

- 2026-12-08 Zoho 邮件转发到 Gmail（O-1）✅ lin@ 收的用户回信已出现在 Gmail
- 2026-12-08 发出 SDST「年中加入用户的义务」询问（O-4）✅ 等回复
- 2026-12-08 回用户 Vance（O-6）✅

- 2026-12-08 授权 Vercel 团队（O-2）✅ 本地已验证能读部署记录和 7 天报错汇总；云端日报 12-09 是否不再 403 待确认。注意：Hobby 计划逐条运行日志只保留 1 小时，事后查单个用户请求查不到

- 2026-12-08 批准删掉 production 上的 `/onboarding` 假页面（PR #169，经 #170 发布，`d31b0ee`）✅
- 2026-12-07 回 HMRC ULJ714（Rekha），附上 Losses PUT 204 的证据 ✅
- 2026-12-07 回用户 Paul（累计季度、Final Declaration）✅
- 2026-12-07 回联系表单用户 Vance ✅
