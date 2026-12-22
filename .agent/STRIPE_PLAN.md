# Stripe 收款集成方案（O-16 / E-261221-08）

> 2026-12-21 用 Stripe 官方插件的 `stripe_implementation_planner` 生成（guide `iguide_61Vybj5hd5tujeJTO41AB6LL0MpPQ`，Stripe 账户「MTD Buddy sandbox」，测试模式）。
> 这个文件会镜像到 GitHub：不写密钥、不写用户信息。

## 已建好的（Stripe 测试模式，2026-12-21）
- 商品 `prod_VqvfFSAS6OF5EG`「MTD Buddy for accounting firms」，税类 `txcd_10103001`（SaaS 业务用）。
- 价格 `price_1UpDogAB6LL0MpPQ29EOIk4M`，lookup_key `firm_per_client_monthly_v1`：GBP，按月，graduated tiered，1–5 个客户 £0，第 6 个起 £3.00。`tax_behavior` = exclusive（D-6：公司有 VAT 登记，£3 不含 VAT，Stripe 加 20%）。Tax 设置默认值已设：exclusive + txcd_10103001；12-21 已用接口设好 head office（12 Box Tree House, London SW6 2PT）和英国 VAT 登记 `taxreg_1UpEM7AB6LL0MpPQCq5rafu3`，Stripe Tax 状态 active；发票上的公司 VAT 号（GB350799667）要在后台加（O-19）。
- 代码里用 lookup_key 取价格，不写死 ID；正式环境建同样 lookup_key 的价格。

## 收谁的钱
- **只收会计所 / 代理账号**（account_type = agent）。个人报税永久免费（owner 2026-11-26），个人账号看不到付费入口（12-22 owner 允许试个人附加项，但先只测意向，不接 Stripe）。
- 计价单位：**每个已授权客户每月**。前 5 个客户 £0，第 6 个起按客户收费（Stripe「graduated tiered」价格，数量 = 已授权客户数）。
- 定价页已承诺：开始收费前至少提前 30 天通知。所以「能收钱」和「开始收钱」是两件事：1-08 前做到能收，现有代理所收到通知 30 天后才执行超过 5 个客户就要付费。

## Stripe 给的方案（我们选的路径）
| 决策 | 选择 | 原因 |
|---|---|---|
| 付款页面 | Stripe 托管 Checkout（跳转） | 默认方案；我们不需要自定义付款页 |
| Managed Payments（Stripe 做 merchant of record） | 不用 | 英国 B2B，我们自己开票、自己处理 VAT |
| 计价 | Graduated tiered：1–5 个客户 £0，6 个起每个 £X | 「前 5 个免费」原样落到价格里，不用写折扣逻辑 |
| 免费阶段 | Freemium：5 个客户以内不要卡 | 降低代理所注册门槛 |
| 管理订阅 | Stripe Customer Portal（换卡、看发票、到期取消） | 零代码；数量由我们的 App 通过 API 同步，不让客户在门户里改 |
| 催收 | Smart Retries + 自动邮件 | Stripe 后台设置，不写代码 |
| 税 | Stripe Tax 收英国 20% VAT（价格不含税），商品税类 SaaS（业务用） | owner 12-21 确认公司有 VAT 登记（D-6） |
| 发票 | Stripe 发票 + 品牌（logo、颜色、页脚） | 订阅自动出发票，在 Stripe 后台对账 |

## 代码怎么做（staging 先，测试模式）
1. **数据库（加法式迁移）**：
   - `billing_subscriptions`：profile_id、stripe_customer_id、stripe_subscription_id、status、quantity、price_id、current_period_end、cancel_at_period_end、updated_at。
   - `stripe_events`：已处理的 event id，用来去重。
2. **接口**：
   - `POST /api/billing/checkout`：只给已登录的代理账号用。创建 Checkout Session（subscription 模式，数量 = 当前已授权客户数），用 HTTP 跳转送进 Stripe。metadata 带 profile_id 和实验编号。按 profile 和操作生成 idempotency key。
   - `POST /api/billing/portal`：创建 Customer Portal 会话并跳转。
   - `POST /api/stripe/webhook`：用原始请求体验签。处理 `checkout.session.completed`、`customer.subscription.created/updated/deleted`、`invoice.paid`、`invoice.payment_failed`。每次都按 ID 重新从 Stripe 取最新对象再写库，不直接用事件里的数据。处理过的 event 在同一个事务里记下来。
3. **数量同步**：代理所加 / 删客户、授权变化时，更新订阅数量（proration 用 `create_prorations`）；每天的 cron 再对一次账。
4. **门槛**：已授权客户超过 5 个、又没有有效订阅时，代理端显示「升级」横幅。30 天通知期过后才拦截新增第 6 个以后的客户；已有客户的申报永远不拦。
5. **测试**：模拟 Stripe 测重试、重复 webhook、乱序 webhook、webhook 早于本地写库；用 Stripe 测试卡（4242…、需要 3DS 的卡、会失败的卡）在 staging 端到端跑一遍。
6. **上线**：正式密钥由 owner 放进 Vercel Production；webhook 地址 `https://mtdbuddy.com/api/stripe/webhook`（staging 用 `https://staging.mtdbuddy.com/api/stripe/webhook`）。

## 要 owner 定的
- **D-5 价格**：✅ owner 2026-12-21 定 **£3 / 客户 / 月**（第 6 个起）。原选项：
  - A：第 6 个客户起 **£2 / 客户 / 月**。
  - B：第 6 个客户起 **£3 / 客户 / 月**（GROWTH_PLAN 的上限）。
  - C：B + 按年付 **£30 / 客户 / 年**（约 17% 折扣）。
  - 参考：要做到 £10k / 月，按 £3 算约需 3,400 个付费客户，按 £2 算约 5,000 个。现在代理客户是 0。
- **D-6 VAT**：✅ owner 2026-12-21：有 VAT 登记 → £3 不含 VAT，Stripe Tax 收英国 20% VAT。原问题：Finance Panda Limited 有没有 VAT 登记？有的话，Stripe Tax 直接开英国 20% VAT 收取，价格写成「不含 VAT」；没有就先只开阈值监控。

## 要 owner 本人做的
- 在 Vercel 项目 `mtdbuddy` 的 **Preview** 环境加 `STRIPE_SECRET_KEY`（测试模式的 sk_test_…）。`STRIPE_WEBHOOK_SECRET` 等我把 staging webhook 建好后再加。**密钥不要贴进对话。**
- Stripe 后台：Branding 里上传 logo、颜色；Billing → Revenue recovery 打开 Smart Retries 和失败付款邮件（我可以先写好清单）。
