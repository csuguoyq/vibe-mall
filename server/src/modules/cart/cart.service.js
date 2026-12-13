import { all, get, run, nowIso } from '../../db/index.js';
import { ApiError } from '../../utils/http.js';

/** 当前用户的购物车：带商品信息、小计与可购买状态 */
export function getCart(userId) {
  const items = all(
    `SELECT ci.id, ci.quantity, p.id AS productId, p.name, p.subtitle, p.price, p.stock, p.cover, p.status
     FROM cartItems ci JOIN products p ON p.id = ci.productId
     WHERE ci.userId = ?
     ORDER BY ci.updatedAt DESC, ci.id DESC`,
    [userId],
  ).map((item) => ({
    ...item,
    // 商品下架或售罄后仍保留在购物车，但不可结算
    available: item.status === 'on_sale' && item.stock > 0,
    subtotal: item.price * item.quantity,
  }));

  // 角标与合计只统计可购买的商品
  const buyable = items.filter((item) => item.available);
  return {
    items,
    totalCount: buyable.reduce((sum, item) => sum + item.quantity, 0),
    totalAmount: buyable.reduce((sum, item) => sum + item.subtotal, 0),
  };
}

/** 加入购物车，同一商品累加数量 */
export function addToCart(userId, productId, quantity) {
  const product = get('SELECT id, stock, status FROM products WHERE id = ?', [productId]);
  if (!product) throw new ApiError(404, '商品不存在');

  const owned = get('SELECT quantity FROM cartItems WHERE userId = ? AND productId = ?', [userId, productId]);
  assertStock(product, (owned?.quantity ?? 0) + quantity);

  const now = nowIso();
  run(
    `INSERT INTO cartItems (userId, productId, quantity, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (userId, productId) DO UPDATE SET quantity = quantity + excluded.quantity, updatedAt = excluded.updatedAt`,
    [userId, productId, quantity, now, now],
  );
  return getCart(userId);
}

/** 修改购物车中某件商品的数量 */
export function updateQuantity(userId, itemId, quantity) {
  const item = get(
    `SELECT p.stock, p.status FROM cartItems ci JOIN products p ON p.id = ci.productId
     WHERE ci.id = ? AND ci.userId = ?`,
    [itemId, userId],
  );
  if (!item) throw new ApiError(404, '购物车中没有该商品');
  assertStock(item, quantity);

  run('UPDATE cartItems SET quantity = ?, updatedAt = ? WHERE id = ?', [quantity, nowIso(), itemId]);
  return getCart(userId);
}

/** 移除购物车中的某件商品 */
export function removeItem(userId, itemId) {
  const { changes } = run('DELETE FROM cartItems WHERE id = ? AND userId = ?', [itemId, userId]);
  if (changes === 0) throw new ApiError(404, '购物车中没有该商品');
  return getCart(userId);
}

export function clearCart(userId) {
  run('DELETE FROM cartItems WHERE userId = ?', [userId]);
  return getCart(userId);
}

/** 商品可购买且库存不小于 wanted，否则抛出对应错误 */
function assertStock(product, wanted) {
  if (product.status !== 'on_sale') throw new ApiError(409, '商品已下架');
  if (product.stock === 0) throw new ApiError(409, '商品已售罄');
  if (wanted > product.stock) throw new ApiError(409, `库存不足，最多可购买 ${product.stock} 件`);
}
