# Vibe 商城

一个简单的前后端分离电商项目，包含**用户、商品、购物车、订单**四个核心模块。

- 前端：Vue 3 + Vite + Vue Router + Pinia + Element Plus
- 后端：Node.js + Express
- 数据库：SQLite（使用 Node 内置的 `node:sqlite`，不需要单独安装数据库）

## 功能

| 模块 | 功能 |
| --- | --- |
| 用户 | 注册、登录、退出，JWT 登录态，路由守卫 |
| 商品 | 商品列表、关键词搜索、分类筛选、排序、分页、商品详情 |
| 购物车 | 加入购物车、修改数量、移除、清空、勾选结算；下架或售罄的商品不可结算 |
| 订单 | 下单、模拟支付、取消订单、确认收货、订单列表与详情 |

## 界面截图

| 商品列表 | 分类筛选与排序 |
| :---: | :---: |
| ![商品列表](docs/screenshots/home.png) | ![分类筛选与排序](docs/screenshots/home-filter.png) |
| **商品详情** | **登录** |
| ![商品详情](docs/screenshots/product-detail.png) | ![登录](docs/screenshots/login.png) |
| **购物车** | **确认订单** |
| ![购物车](docs/screenshots/cart.png) | ![确认订单](docs/screenshots/checkout.png) |
| **订单列表** | **订单详情** |
| ![订单列表](docs/screenshots/orders.png) | ![订单详情](docs/screenshots/order-detail.png) |

## 快速开始

环境要求：Node.js ≥ 22.5（`node:sqlite` 从该版本开始内置）。

```bash
pnpm install     # 使用 npm 也可以：npm install
pnpm dev         # 同时启动前后端
```

- 前端：http://localhost:5173 （接口请求由 Vite 代理到后端）
- 后端：http://localhost:3000

首次启动会自动建表并写入演示数据（26 件商品、6 个分类）。演示账号：`demo` / `demo123456`。

其它命令：

```bash
pnpm test        # 后端接口测试（31 个用例）
pnpm build       # 构建前端到 web/dist
pnpm start       # 仅启动后端，并托管构建后的前端：http://localhost:3000
```

> 想恢复初始数据：删除 `server/data/app.db` 后重启即可。

## 目录结构

```text
├── docs/
│   └── screenshots/             # README 用到的界面截图
├── server/                      # 后端
│   ├── src/
│   │   ├── index.js             # 入口：初始化演示数据、启动服务
│   │   ├── app.js               # Express 应用、路由挂载、托管前端构建产物
│   │   ├── config.js            # 端口、密钥、数据库路径等配置
│   │   ├── db/                  # 建表（schema）、数据库连接与事务（index）、演示数据（seed）
│   │   ├── middleware/          # JWT 鉴权、统一错误处理
│   │   ├── routes/api.js        # 把各业务模块挂到 /api 下
│   │   ├── modules/             # 业务模块，每个模块分 routes / controller / service 三层
│   │   │   ├── user/            # 注册、登录、当前用户
│   │   │   ├── product/         # 商品与分类
│   │   │   ├── cart/            # 购物车
│   │   │   └── order/           # 订单
│   │   └── utils/               # 统一响应与异常、参数校验、Token
│   └── test/api.test.js         # 接口测试
└── web/                         # 前端
    └── src/
        ├── api/                 # 请求封装（request、token）与各模块接口（index）
        ├── components/          # 顶栏、商品卡片、订单商品清单等公共组件
        ├── composables/         # 登录后回跳、订单操作确认
        ├── constants/order.js   # 订单状态文案、配色、图标
        ├── router/              # 路由与登录守卫
        ├── stores/              # Pinia：用户（user）、购物车（cart）
        ├── styles/main.css      # 主题变量与通用样式
        ├── utils/format.js      # 金额、时间格式化
        └── views/               # 页面：首页、商品详情、购物车、结算、订单、登录注册
```

## 接口

所有接口以 `/api` 为前缀。标有 ✓ 的接口需要在请求头携带 `Authorization: Bearer <token>`。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| POST | `/api/auth/register` | 注册：`{ username, password, nickname? }`，成功直接返回登录态 |
| POST | `/api/auth/login` | 登录：`{ username, password }` |
| GET | `/api/auth/me` | 当前用户信息 ✓ |
| GET | `/api/products` | 商品列表，支持 `keyword`、`categoryId`、`sort`（`new` / `sales` / `priceAsc` / `priceDesc`）、`page`、`pageSize` |
| GET | `/api/products/:id` | 商品详情 |
| GET | `/api/categories` | 分类列表 |
| GET | `/api/cart` | 购物车 ✓ |
| POST | `/api/cart` | 加入购物车：`{ productId, quantity }`，同一商品累加数量 ✓ |
| PATCH | `/api/cart/items/:id` | 修改数量：`{ quantity }` ✓ |
| DELETE | `/api/cart/items/:id` | 移除一件商品 ✓ |
| DELETE | `/api/cart` | 清空购物车 ✓ |
| POST | `/api/orders` | 下单：`{ cartItemIds, receiver: { name, phone, address }, remark? }` ✓ |
| GET | `/api/orders` | 订单列表，支持 `status`、`page`、`pageSize` ✓ |
| GET | `/api/orders/:id` | 订单详情 ✓ |
| POST | `/api/orders/:id/pay` | 模拟支付 ✓ |
| POST | `/api/orders/:id/cancel` | 取消订单 ✓ |
| POST | `/api/orders/:id/confirm` | 确认收货 ✓ |

购物车的每个写接口都会返回最新的完整购物车，前端直接整体替换。

## 约定与设计

**响应格式**

```json
{ "code": 0, "message": "ok", "data": {} }
```

成功时 `code` 为 0；失败时 HTTP 状态码与 `code` 一致（400 参数错误、401 未登录、404 不存在、409 业务冲突等），`message` 是可直接展示给用户的提示。

**金额**：一律以“分”为单位存整数，前端展示时再换算成元，避免浮点误差。

**鉴权**：登录后签发 JWT（有效期 7 天），前端存在 `localStorage`。接口返回 401 时，前端清除本地登录态并跳转登录页，登录后回到原页面。

**订单状态流转**

```text
待付款 ──支付──▶ 待收货 ──确认收货──▶ 已完成
  │
  └─取消─▶ 已取消
```

支付为模拟支付，成功后直接进入“待收货”（演示项目没有商户发货环节）。

**下单的可靠性**

- 下单在一个事务内完成：校验库存 → 扣减库存 → 写入订单与商品快照 → 移除已结算的购物车项，任一步失败整体回滚。
- 扣库存使用带条件的 `UPDATE ... WHERE stock >= ?`，并发下单时不会超卖。
- 订单保存下单时的商品名、价格快照，之后的调价不影响历史订单。
- 取消订单时退回库存。

## 配置

通过环境变量配置，均有默认值：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PORT` | `3000` | 后端端口 |
| `JWT_SECRET` | 开发用固定值 | **生产环境必须替换**，否则 Token 可被伪造 |
| `DB_FILE` | `server/data/app.db` | SQLite 文件路径，设为 `:memory:` 则使用内存数据库 |

## 说明

- 商品封面是内联的 SVG（渐变底色 + Emoji），项目不依赖任何外部图片资源。
- 前端整体引入了 Element Plus，打包体积约 1 MB（gzip 后约 340 KB）；对体积有要求时可以改为按需引入。
- 未实现的部分：真实支付、商户端与后台管理、物流、优惠券。
