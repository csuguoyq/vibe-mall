import { all, get, run, transaction, nowIso } from '../../db/index.js';
import { ApiError } from '../../utils/http.js';

/**
 * 订单状态流转：
 * PENDING_PAYMENT 待付款 →（支付）SHIPPED 待收货 →（确认收货）COMPLETED 已完成
 * PENDING_PAYMENT 待付款 →（取消）CANCELLED 已取消
 */
export const ORDER_STATUSES = ['PENDING_PAYMENT', 'SHIPPED', 'COMPLETED', 'CANCELLED'];

/**
 * 购物车结算下单。
 * 校验库存 → 扣减库存 → 写入订单与商品快照 → 移除已结算的购物车项，整体在一个事务内完成。
 */
export function createOrder(userId, { cartItemIds, receiverName, receiverPhone, receiverAddress, remark }) {
  return transaction(() => {
    const ids = [...new Set(cartItemIds)];
    const placeholders = ids.map(() => '?').join(', ');
    const cartItems = all(
      `SELECT ci.quantity, p.id AS productId, p.name, p.price, p.cover, p.stock, p.status
       FROM cartItems ci JOIN products p ON p.id = ci.productId
       WHERE ci.userId = ? AND ci.id IN (${placeholders})`,
      [userId, ...ids],
    );
    if (cartItems.length === 0) throw new ApiError(400, '请选择要结算的商品');

    const items = cartItems.map((item) => {
      if (item.status !== 'on_sale') throw new ApiError(409, `「${item.name}」已下架`);
      // 扣库存时带上剩余库存条件，并发下单也不会超卖
      const { changes } = run(
        "UPDATE products SET stock = stock - ? WHERE id = ? AND status = 'on_sale' AND stock >= ?",
        [item.quantity, item.productId, item.quantity],
      );
      if (changes === 0) throw new ApiError(409, `「${item.name}」库存不足，仅剩 ${item.stock} 件`);

      return {
        productId: item.productId,
        productName: item.name,
        cover: item.cover,
        price: item.price,
        quantity: item.quantity,
      };
    });

    const { lastInsertRowid: orderId } = run(
      `INSERT INTO orders (userId, status, totalAmount, receiverName, receiverPhone, receiverAddress, remark, createdAt)
       VALUES (?, 'PENDING_PAYMENT', ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        items.reduce((sum, item) => sum + item.price * item.quantity, 0),
        receiverName,
        receiverPhone,
        receiverAddress,
        remark,
        nowIso(),
      ],
    );
    for (const item of items) {
      run(
        'INSERT INTO orderItems (orderId, productId, productName, cover, price, quantity) VALUES (?, ?, ?, ?, ?, ?)',
        [orderId, item.productId, item.productName, item.cover, item.price, item.quantity],
      );
    }
    run(`DELETE FROM cartItems WHERE userId = ? AND id IN (${placeholders})`, [userId, ...ids]);

    return getOrder(userId, orderId);
  });
}

export function listOrders(userId, { status, page, pageSize }) {
  const params = [userId];
  let where = 'WHERE userId = ?';
  if (status) {
    where += ' AND status = ?';
    params.push(status);
  }

  const { total } = get(`SELECT COUNT(*) AS total FROM orders ${where}`, params);
  const orders = all(
    `SELECT * FROM orders ${where} ORDER BY createdAt DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  if (orders.length === 0) return { list: [], total, page, pageSize };

  // 一次查出本页订单的全部商品明细，再按订单分组，避免 N+1 查询
  const placeholders = orders.map(() => '?').join(', ');
  const itemsByOrder = new Map(orders.map((order) => [order.id, []]));
  for (const item of all(`SELECT * FROM orderItems WHERE orderId IN (${placeholders})`, orders.map((order) => order.id))) {
    itemsByOrder.get(item.orderId).push(item);
  }

  return { list: orders.map((order) => ({ ...order, items: itemsByOrder.get(order.id) })), total, page, pageSize };
}

/** 订单详情（含商品明细），只能查看自己的订单 */
export function getOrder(userId, orderId) {
  const order = getOwnedOrder(userId, orderId);
  const items = all(
    'SELECT productId, productName, cover, price, quantity FROM orderItems WHERE orderId = ?',
    [order.id],
  );
  return { ...order, items };
}

/** 模拟支付：支付成功后直接发货，并累计商品销量 */
export function payOrder(userId, orderId) {
  return transition(userId, orderId, {
    from: 'PENDING_PAYMENT',
    to: 'SHIPPED',
    timeField: 'paidAt',
    errorMessage: '当前订单状态无法支付',
    // 真实场景应调用支付网关，以支付回调驱动状态流转
    syncProducts: (items) => adjustProducts(items, 'sales', '+'),
  });
}

/** 取消订单：退回占用的库存 */
export function cancelOrder(userId, orderId) {
  return transition(userId, orderId, {
    from: 'PENDING_PAYMENT',
    to: 'CANCELLED',
    timeField: 'cancelledAt',
    errorMessage: '仅待付款的订单可以取消',
    syncProducts: (items) => adjustProducts(items, 'stock', '+'),
  });
}

export function confirmOrder(userId, orderId) {
  return transition(userId, orderId, {
    from: 'SHIPPED',
    to: 'COMPLETED',
    timeField: 'finishedAt',
    errorMessage: '当前订单状态无法确认收货',
  });
}

/**
 * 订单状态流转：仅允许 from → to，并写入对应时间戳。
 * 状态变更与商品数据同步（syncProducts）在同一事务内，不会出现半成功。
 */
function transition(userId, orderId, { from, to, timeField, errorMessage, syncProducts }) {
  const order = getOwnedOrder(userId, orderId);
  if (order.status !== from) throw new ApiError(409, errorMessage);
  const items = all('SELECT productId, quantity FROM orderItems WHERE orderId = ?', [order.id]);

  transaction(() => {
    run(`UPDATE orders SET status = ?, ${timeField} = ? WHERE id = ?`, [to, nowIso(), order.id]);
    syncProducts?.(items);
  });
  return getOrder(userId, order.id);
}

/** 按订单明细调整商品库存或销量 */
function adjustProducts(items, column, operator) {
  for (const item of items) {
    run(`UPDATE products SET ${column} = ${column} ${operator} ? WHERE id = ?`, [item.quantity, item.productId]);
  }
}

function getOwnedOrder(userId, orderId) {
  const order = get('SELECT * FROM orders WHERE id = ? AND userId = ?', [orderId, userId]);
  if (!order) throw new ApiError(404, '订单不存在');
  return order;
}
