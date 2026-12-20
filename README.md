# NexMart 2.2.2 管理端 · 商城运营

管理端用于维护商品、首页、促销和订单，处理退款及人工客服消息。技术栈为 Vue 3、Vite、Pinia 和 Element Plus。AI 导购面向用户，管理端负责配置商品和活动等业务数据。

[本次更新](CHANGELOG.md) · [后端与数据库配置](https://github.com/EricSu-Dev/NexMart) · [用户端](https://github.com/EricSu-Dev/NexMart-user)

## 2.2.2 · 分类拖拽排序与优惠券筛选

分类管理改为首页模块式的拖拽排序，去掉排序值显示；新增分类默认取最大排序值 +1。优惠券管理新增「未过期」勾选框，快速过滤领取未截止的券。配合 2.2.2 后端使用，分类排序接口与券未过期筛选需后端同步升级。

## 2.2.1 · 秒杀绑定与券领取截止提示

“绑定秒杀项”弹窗只展示符合候选条件的未绑定项。秒杀库存为零的商品、领取已截止的订单券仍可在管理列表中查阅。请先升级后端至 2.2.1，旧接口无法识别 bindingCandidates 参数。

优惠券管理、积分商城管理和秒杀项中的“秒杀订单券”在领取截止后显示“已过期”。这表示不能再领取该券，已领券的使用期限另行计算。上下架筛选和操作仍按实际状态执行。

## 2.2.0 · 查单与运营概览

订单列表可按完整订单号或下单时的商品名称片段查询。配合 2.2.0 后端，输入“耳机”并选择订单状态，就能查看匹配订单及其中的其他商品。

概览支持近 30、90 或 365 天的趋势、订单状态分布和热销商品 Top 5。收起或展开侧栏时，图表随可用宽度调整。商品列表和首页选品统一了缺图占位，订单与客服商品卡可以正确展示 0 元活动价。

## 运营操作

| 页面 | 操作与结果 |
| --- | --- |
| 首页模块 | 热销按销量、新品按创建时间、“为你推荐”按用户偏好自动展示。也可手动选品并调整顺序 |
| 商品管理 | 维护价格、规格与上下架状态。缺货时点“补充库存”，填写修改后的库存数量，多规格逐行修改并自动汇总 |
| 优惠券与秒杀 | 管理活动时段、适用商品或券，核对绑定规格与库存 |
| 订单与售后 | 查看订单、处理发货和退款，核对订单明细与退款金额 |
| 人工客服 | 接收实时会话，结合商品或订单卡片处理咨询 |

手动选品中的下架或售空商品仍可在管理端查看，恢复可售后按原顺序展示。遇到库存冲突时请重新读取详情再保存。当前补货沿用完整商品更新接口，若其他人同时改价或下架，旧弹窗可能覆盖这些改动。请避免同时编辑同一商品。

## 本地运行

先启动配套后端，使用具有相应权限的管理账号。建议使用 Node.js 22 和 npm，在本仓库根目录执行以下命令。

```bash
npm ci
npm run dev
```

打开 [管理端](http://localhost:8086/admin/)。开发服务器代理 `/api` 和 `/ws` 到本机 8087。若订单提醒或客服无法连接，检查登录状态、票据请求和代理的 WebSocket 升级配置。

执行 `npm run build` 生成 `dist/`。部署时使用 `/admin/` 基路径，为前端路由配置回退，保留同源 API 和 WebSocket 转发。演示账号仅限隔离环境，公开部署前须更换默认凭据并核对登录页提示。

## 维护入口

[首页模块](src/views/home/HomeSectionList.vue) · [商品与库存](src/views/product/ProductList.vue) · [订单通知](src/utils/websocket.js) · [客服连接](src/stores/customerService.js)

[后端镜像](https://gitee.com/EricSu-Dev/NexMart) · [用户端镜像](https://gitee.com/EricSu-Dev/NexMart-user)

## 项目截图

以下截图保留原有页面示例，部分界面早于本次改版。

![概览统计](docs/images/admin-dashboard.png)
![首页模块管理](docs/images/admin-home-section.png)
![商品管理](docs/images/admin-product.png)
![优惠券管理](docs/images/admin-coupon.png)
![秒杀活动管理](docs/images/admin-seckill-activity.png)
![秒杀项管理](docs/images/admin-seckill-item.png)
![订单管理](docs/images/admin-order.png)
![客服后台](docs/images/admin-cs.png)
