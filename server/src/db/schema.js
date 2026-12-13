/**
 * 表结构。
 * - 金额（price、totalAmount）统一以"分"为单位存储，避免浮点误差
 * - 时间统一存 ISO 8601 字符串（UTC），由前端按本地时区展示
 */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  username     TEXT    NOT NULL UNIQUE,
  passwordHash TEXT    NOT NULL,
  nickname     TEXT    NOT NULL,
  phone        TEXT    NOT NULL DEFAULT '',
  createdAt    TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT    NOT NULL UNIQUE,
  sort INTEGER NOT NULL DEFAULT 0
);

-- status：on_sale 在售 / off_sale 下架
CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  categoryId  INTEGER NOT NULL REFERENCES categories(id),
  name        TEXT    NOT NULL,
  subtitle    TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  price       INTEGER NOT NULL,
  stock       INTEGER NOT NULL DEFAULT 0,
  sales       INTEGER NOT NULL DEFAULT 0,
  cover       TEXT    NOT NULL DEFAULT '',
  status      TEXT    NOT NULL DEFAULT 'on_sale',
  createdAt   TEXT    NOT NULL
);

CREATE TABLE IF NOT EXISTS cartItems (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  userId    INTEGER NOT NULL REFERENCES users(id),
  productId INTEGER NOT NULL REFERENCES products(id),
  quantity  INTEGER NOT NULL,
  createdAt TEXT    NOT NULL,
  updatedAt TEXT    NOT NULL,
  UNIQUE (userId, productId)
);

-- PENDING_PAYMENT 待付款 / SHIPPED 待收货 / COMPLETED 已完成 / CANCELLED 已取消
CREATE TABLE IF NOT EXISTS orders (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  userId          INTEGER    NOT NULL REFERENCES users(id),
  status          TEXT        NOT NULL CHECK (status IN ('PENDING_PAYMENT', 'SHIPPED', 'COMPLETED', 'CANCELLED')),
  totalAmount     INTEGER     NOT NULL,
  receiverName    TEXT        NOT NULL,
  receiverPhone   TEXT        NOT NULL,
  receiverAddress TEXT        NOT NULL,
  remark          TEXT        NOT NULL DEFAULT '',
  createdAt       TEXT        NOT NULL,
  paidAt          TEXT,
  finishedAt      TEXT,
  cancelledAt     TEXT
);

-- 订单商品快照：下单后不受商品调价、改名、删除的影响，因此 productId 不设外键
CREATE TABLE IF NOT EXISTS orderItems (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  orderId     INTEGER NOT NULL REFERENCES orders(id),
  productId   INTEGER NOT NULL,
  productName TEXT    NOT NULL,
  cover       TEXT    NOT NULL DEFAULT '',
  price       INTEGER NOT NULL,
  quantity    INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(categoryId);
CREATE INDEX IF NOT EXISTS idx_cartItems_user ON cartItems(userId);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(userId, createdAt);
CREATE INDEX IF NOT EXISTS idx_orderItems_order ON orderItems(orderId);
`;
