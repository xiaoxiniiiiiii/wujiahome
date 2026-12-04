# Wujia Home

React + Vite 家居百货网站，包含本地 Express 管理接口。全项目按 UTF-8 读写。

## 启动

依赖已安装。本次使用 Node.js 24。重新安装时使用 `npm i`。

```powershell
npm run dev -- --host 0.0.0.0 --port 5173 --strictPort
```

此命令同时启动 Vite 和 3001 端口的 API。前台：`http://localhost:5173/`，后台：`http://localhost:5173/#admin`。API 只监听 127.0.0.1，由 Vite 代理访问。

本地 `.env` 已生成随机初始管理密码，用户名为 `admin`。密码只保存在 `.env`，不进入前端代码和 Git。修改后重启服务器生效；服务器重启后需要重新登录。

```powershell
npm run check
npm run build
```

接口检查使用隔离的临时数据，不修改实际商店。按用户要求未进行浏览器验证。

## 功能

- 5 个类目，每类 20 件商品，共 100 件，目前美元价格 $20–$449；筛选器及后台支持 $2–$500。
- 毛巾、浴巾、浴袍和毛巾架已替换为床头柜、储物凳、鞋架、置物推车、换鞋凳、衣帽架、淋浴收纳篮、脚踏垃圾桶及浴缸托盘。服务启动时自动迁移旧商品，保留其他商品及历史订单；替代商品使用新编号。
- 参考模板的黄色 `#ffd21d`、黑色和浅灰色，以及搜索/分类/大横幅/商品网格结构。无渐变色。
- 英文界面、搜索、类别/价格筛选、排序、收藏、商品详情。
- Add to Cart 加入并展开右侧购物车；Buy Now 加入后进入结算。
- 保存订单并跳转支付；PayPal、Visa 和信用卡图标及选择。
- 管理员登录、商品名称/价格/库存/上下架编辑、订单查看、已付款订单物流管理。
- 订单追踪需订单号与结算邮箱匹配，不对外展示收货地址。
- 清晰分组的公司主体、商品分类、客户服务、法律、联系方式页脚。
- 关于我们、付款、退货退款、取消、发货、隐私、DMCA、17 部分服务条款。
- imagegen 生成的本地 WebP 图片，详见 [图片说明](ASSETS.md)。字体随项目本地打包。

## 数据与主体

商品与订单保存在 `data/store.json`，重启后保留。首次启动从 `src/catalog.js` 初始化；已有数据不会被种子覆盖，后续使用后台编辑。`data/` 不上传 GitHub。

公司：永春景唇贞百货店(个体工商户)

邮箱：xiaoleishangmao6@outlook.com

地址：No. 192 - 196, Daoluotou Street, Taoting Town, Yongchun County, Fujian Province - 110

注册号和电话尚未提供，显示 `Not provided`，未编造。取得后修改 `src/catalog.js` 中的 `company`。

## 支付

当前未配置商户密钥，所有选项明确显示演示支付，并跳转演示结果页。演示订单为 `Demo — unpaid`，不收费、不标记已付款，也不能在后台伪造为已付款。

在本地 `.env` 配置，勿上传或粘贴密钥到聊天：

- PayPal：`PAYPAL_CLIENT_ID`、`PAYPAL_CLIENT_SECRET`、`PAYPAL_ENV=sandbox`。真实商户使用 `PAYPAL_ENV=live`。服务端创建并验证捕获金额及币种；测试结果为 `Sandbox — paid`。
- 银行卡：`STRIPE_SECRET_KEY` 与 `STRIPE_WEBHOOK_SECRET`。Stripe Hosted Checkout 的卡种取决于商户支持。公网 webhook 为 `https://你的域名/api/payments/stripe/webhook`，订阅 `checkout.session.completed`、`checkout.session.async_payment_succeeded`。验证签名/金额/币种；测试支付不计入真实收入。
- `SITE_ORIGIN` 改为实际前台域名，重启接口。

接口按 [PayPal Orders v2](https://developer.paypal.com/api/orders/v2) 和 [Stripe Checkout](https://docs.stripe.com/api/checkout/sessions/create) 编写。未提供商户密钥，未做真实收款联调；演示跳转不代表收款成功。

## 上线前

本项目是可运行的本地商店演示，尚未部署公网。30 天退货、满 $100 包邮/否则 $8、2–5 工作日处理、7–15 工作日配送是初始政策方案，经营者需根据实际履约确认。

补全注册号和电话，核对实际产品数量/材质/尺寸、供应商、灯具电气要求、配送地区、税费、退货流程和政策。AI 图片不是供应商实拍，也不证明实际产品合规认证。

配置 HTTPS、静态托管与 `/api` 反向代理、支付 webhook、备份和交易邮件。JSON 存储适用于本地单进程；生产需数据库事务、并发库存预留和数据保留策略。当前确认真实付款后扣库存，不提供支付期间库存预留。PayPal 关闭返回页后的异步对账/webhook、实际退款执行、自动发邮件需要后续接入。

## Git 上传规则

在当前 `main` 开发，未创建子分支。提交源码、WebP 资源、锁文件、构建配置、README 和 `.env.example`。`.gitignore` 排除 `.env`、`node_modules/`、`dist/`、`data/`、`tmp/`、日志和参考 HTML。`.gitattributes` 统一文本 LF、图片二进制。

上传前检查 `git status --short` 和 `git diff --cached --name-only`，确认没有密钥或订单数据。本次未自动提交或推送远程。
