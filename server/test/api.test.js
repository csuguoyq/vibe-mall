import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';

// 测试文件运行在独立进程中：使用内存数据库，不落盘
process.env.DB_FILE = ':memory:';
process.env.JWT_SECRET = 'test-secret';

const { createApp } = await import('../src/app.js');
const { seedDemoData } = await import('../src/db/seed.js');
const { get, run, isUniqueViolation } = await import('../src/db/index.js');

seedDemoData();

const server = createApp().listen(0);
await once(server, 'listening');
const baseUrl = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

/** 发送 JSON 请求，返回 { status, body } */
async function api(method, path, { token, body } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: {
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

/** 注册一个新用户，返回 { token, user } */
async function signup(prefix) {
  const username = `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
  const { status, body } = await api('POST', '/api/auth/register', { body: { username, password: '123456' } });
  assert.equal(status, 200, body.message);
  return body.data;
}

/** 按名称查询商品 */
const stockOf = (name) => get('SELECT id, price, stock, sales FROM products WHERE name = ?', [name]);
/** 查询某用户购物车中某件商品的记录 id */
const cartItemId = (userId, productId) =>
  get('SELECT id FROM cartItems WHERE userId = ? AND productId = ?', [userId, productId]).id;

const HEADPHONES = '声动 FreeBuds 无线降噪耳机';
const COFFEE = '精品咖啡豆 1kg';
const NUTS = '每日坚果 30 日装';
const CAMERA = '光影 M50 微单相机';

const RECEIVER = { name: '张三', phone: '13800138000', address: '北京市朝阳区望京街道 1 号院' };

test('商品列表、搜索、排序与详情', async (t) => {
  await t.test('默认分页：每页 12 条，共 26 件在售商品', async () => {
    const { status, body } = await api('GET', '/api/products');
    assert.equal(status, 200);
    assert.equal(body.code, 0);
    assert.equal(body.data.list.length, 12);
    assert.equal(body.data.total, 26);
    assert.equal(body.data.page, 1);
    assert.equal(body.data.pageSize, 12);
  });

  await t.test('分页参数：无法解析时取默认值，越界时收敛到边界', async () => {
    const { body } = await api('GET', '/api/products?page=abc&pageSize=9999');
    assert.equal(body.data.page, 1);
    assert.equal(body.data.pageSize, 50);
    assert.equal(body.data.list.length, 26);

    const negative = await api('GET', '/api/products?page=-5&pageSize=0');
    assert.equal(negative.body.data.page, 1);
    assert.equal(negative.body.data.pageSize, 1);
  });

  await t.test('非法的分类 id 视为不筛选', async () => {
    for (const categoryId of ['0', 'abc', '-1']) {
      const { body } = await api('GET', `/api/products?categoryId=${categoryId}`);
      assert.equal(body.data.total, 26, `categoryId=${categoryId}`);
    }
    assert.equal((await api('GET', '/api/products?categoryId=99999')).body.data.total, 0);
  });

  await t.test('关键词搜索', async () => {
    const { body } = await api('GET', `/api/products?keyword=${encodeURIComponent('咖啡')}`);
    assert.equal(body.data.total, 1);
    assert.equal(body.data.list[0].name, COFFEE);
  });

  await t.test('关键词中的 LIKE 通配符会被转义', async () => {
    const { body } = await api('GET', '/api/products?keyword=%25');
    assert.equal(body.data.total, 0);
  });

  await t.test('按分类筛选', async () => {
    const { body: categories } = await api('GET', '/api/categories');
    assert.equal(categories.data.length, 6);
    const { body } = await api('GET', `/api/products?categoryId=${categories.data[0].id}`);
    assert.equal(body.data.total, 6);
  });

  await t.test('按价格升序排列', async () => {
    const { body } = await api('GET', '/api/products?sort=priceAsc&pageSize=50');
    const prices = body.data.list.map((item) => item.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  await t.test('详情包含分类名，金额以分为单位', async () => {
    const { status, body } = await api('GET', `/api/products/${stockOf(HEADPHONES).id}`);
    assert.equal(status, 200);
    assert.equal(body.data.name, HEADPHONES);
    assert.equal(body.data.categoryName, '手机数码');
    assert.equal(body.data.price, 79900);
  });

  await t.test('不存在的商品返回 404', async () => {
    const { status, body } = await api('GET', '/api/products/99999');
    assert.equal(status, 404);
    assert.equal(body.code, 404);
  });
});

test('注册登录 → 购物车 → 下单 → 支付 → 收货全流程', async (t) => {
  let alice;
  let token;

  await t.test('注册成功，返回 Token 且不含密码哈希', async () => {
    alice = await signup('alice');
    token = alice.token;
    assert.equal(typeof token, 'string');
    assert.equal(alice.user.passwordHash, undefined);
  });

  await t.test('用户名重复或格式不符时注册失败', async () => {
    const username = `dup_${Math.random().toString(36).slice(2, 10)}`;
    assert.equal((await api('POST', '/api/auth/register', { body: { username, password: '123456' } })).status, 200);
    assert.equal((await api('POST', '/api/auth/register', { body: { username, password: '123456' } })).status, 409);

    const badName = await api('POST', '/api/auth/register', { body: { username: 'ab', password: '123456' } });
    assert.equal(badName.status, 400);
    const badPassword = await api('POST', '/api/auth/register', { body: { username: 'carol', password: '123' } });
    assert.equal(badPassword.status, 400);
  });

  await t.test('登录：密码正确返回 Token，用户名或密码错误返回 401', async () => {
    const ok = await api('POST', '/api/auth/login', { body: { username: 'demo', password: 'demo123456' } });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.data.token);
    assert.equal(ok.body.data.user.username, 'demo');

    const wrongPassword = await api('POST', '/api/auth/login', { body: { username: 'demo', password: 'wrong-pass' } });
    assert.equal(wrongPassword.status, 401);
    const unknownUser = await api('POST', '/api/auth/login', { body: { username: 'ghost', password: '123456' } });
    assert.equal(unknownUser.status, 401);
  });

  await t.test('鉴权：未登录或伪造 Token 返回 401', async () => {
    assert.equal((await api('GET', '/api/auth/me')).status, 401);
    assert.equal((await api('GET', '/api/auth/me', { token: 'fake.token.value' })).status, 401);
    assert.equal((await api('GET', '/api/cart')).status, 401);
    assert.equal((await api('GET', '/api/orders')).status, 401);

    const me = await api('GET', '/api/auth/me', { token });
    assert.equal(me.body.data.user.username, alice.user.username);
  });

  await t.test('加入购物车，同一商品累加数量', async () => {
    const headphones = stockOf(HEADPHONES);
    let { body } = await api('POST', '/api/cart', { token, body: { productId: headphones.id, quantity: 2 } });
    assert.equal(body.data.items.length, 1);
    assert.equal(body.data.items[0].quantity, 2);
    assert.equal(body.data.items[0].subtotal, headphones.price * 2);
    assert.equal(body.data.totalCount, 2);
    assert.equal(body.data.totalAmount, headphones.price * 2);

    ({ body } = await api('POST', '/api/cart', { token, body: { productId: headphones.id, quantity: 1 } }));
    assert.equal(body.data.items.length, 1);
    assert.equal(body.data.items[0].quantity, 3);
  });

  await t.test('参数不合法时加入购物车失败', async () => {
    const headphones = stockOf(HEADPHONES);
    const zero = await api('POST', '/api/cart', { token, body: { productId: headphones.id, quantity: 0 } });
    assert.equal(zero.status, 400);
    const missing = await api('POST', '/api/cart', { token, body: { productId: 99999, quantity: 1 } });
    assert.equal(missing.status, 404);
  });

  await t.test('修改购物车数量', async () => {
    const itemId = cartItemId(alice.user.id, stockOf(HEADPHONES).id);
    const { status, body } = await api('PATCH', `/api/cart/items/${itemId}`, { token, body: { quantity: 1 } });
    assert.equal(status, 200);
    assert.equal(body.data.items[0].quantity, 1);
    assert.equal((await api('PATCH', `/api/cart/items/${itemId}`, { token, body: { quantity: 100 } })).status, 400);
  });

  await t.test('移除购物车商品，重复移除返回 404', async () => {
    const coffee = stockOf(COFFEE);
    const { body } = await api('POST', '/api/cart', { token, body: { productId: coffee.id, quantity: 1 } });
    const itemId = body.data.items.find((item) => item.productId === coffee.id).id;

    const removed = await api('DELETE', `/api/cart/items/${itemId}`, { token });
    assert.equal(removed.body.data.items.some((item) => item.productId === coffee.id), false);
    assert.equal((await api('DELETE', `/api/cart/items/${itemId}`, { token })).status, 404);
  });

  let order;

  await t.test('下单：生成订单、扣减库存、移除已结算的购物车商品', async () => {
    const headphones = stockOf(HEADPHONES);
    const coffee = stockOf(COFFEE);
    const nuts = stockOf(NUTS);
    await api('POST', '/api/cart', { token, body: { productId: coffee.id, quantity: 2 } });
    await api('POST', '/api/cart', { token, body: { productId: nuts.id, quantity: 1 } });

    const cartItemIds = [cartItemId(alice.user.id, headphones.id), cartItemId(alice.user.id, coffee.id)];
    const { status, body } = await api('POST', '/api/orders', {
      token,
      body: { cartItemIds, receiver: RECEIVER, remark: '尽快发货' },
    });
    assert.equal(status, 200, body.message);
    order = body.data;
    assert.equal(order.status, 'PENDING_PAYMENT');
    assert.equal(order.totalAmount, headphones.price + coffee.price * 2);
    assert.equal(order.items.length, 2);
    assert.equal(order.receiverName, RECEIVER.name);
    assert.equal(order.remark, '尽快发货');

    assert.equal(stockOf(HEADPHONES).stock, headphones.stock - 1);
    assert.equal(stockOf(COFFEE).stock, coffee.stock - 2);
    // 未结算的商品不扣库存
    assert.equal(stockOf(NUTS).stock, nuts.stock);

    const { body: cart } = await api('GET', '/api/cart', { token });
    assert.deepEqual(cart.data.items.map((item) => item.productId), [nuts.id]);
  });

  await t.test('订单保存下单时的价格快照', async () => {
    const coffee = stockOf(COFFEE);
    run('UPDATE products SET price = ? WHERE id = ?', [coffee.price + 10000, coffee.id]);
    const { body } = await api('GET', `/api/orders/${order.id}`, { token });
    assert.equal(body.data.items.find((item) => item.productId === coffee.id).price, coffee.price);
    assert.equal(body.data.totalAmount, order.totalAmount);
    run('UPDATE products SET price = ? WHERE id = ?', [coffee.price, coffee.id]);
  });

  await t.test('订单列表支持按状态筛选', async () => {
    assert.equal((await api('GET', '/api/orders', { token })).body.data.total, 1);
    assert.equal((await api('GET', '/api/orders?status=SHIPPED', { token })).body.data.total, 0);
    assert.equal((await api('GET', '/api/orders?status=UNKNOWN', { token })).status, 400);
  });

  await t.test('支付：订单变为待收货并累计销量', async () => {
    const headphones = stockOf(HEADPHONES);
    const coffee = stockOf(COFFEE);
    const { status, body } = await api('POST', `/api/orders/${order.id}/pay`, { token });
    assert.equal(status, 200, body.message);
    assert.equal(body.data.status, 'SHIPPED');
    assert.ok(body.data.paidAt);
    assert.equal(stockOf(HEADPHONES).sales, headphones.sales + 1);
    assert.equal(stockOf(COFFEE).sales, coffee.sales + 2);

    // 已支付的订单不能重复支付或取消
    assert.equal((await api('POST', `/api/orders/${order.id}/pay`, { token })).status, 409);
    assert.equal((await api('POST', `/api/orders/${order.id}/cancel`, { token })).status, 409);
  });

  await t.test('确认收货：订单变为已完成', async () => {
    const { body } = await api('POST', `/api/orders/${order.id}/confirm`, { token });
    assert.equal(body.data.status, 'COMPLETED');
    assert.ok(body.data.finishedAt);
    assert.equal((await api('POST', `/api/orders/${order.id}/confirm`, { token })).status, 409);
  });

  await t.test('取消订单：退回库存，不影响销量', async () => {
    const nuts = stockOf(NUTS);
    const created = await api('POST', '/api/orders', {
      token,
      body: { cartItemIds: [cartItemId(alice.user.id, nuts.id)], receiver: RECEIVER },
    });
    assert.equal(created.status, 200, created.body.message);

    const { body } = await api('POST', `/api/orders/${created.body.data.id}/cancel`, { token });
    assert.equal(body.data.status, 'CANCELLED');
    assert.ok(body.data.cancelledAt);
    assert.equal(stockOf(NUTS).stock, nuts.stock);
    assert.equal(stockOf(NUTS).sales, nuts.sales);
  });

  await t.test('抢购：库存不足时下单失败，且不扣库存、不清空购物车', async () => {
    const camera = stockOf(CAMERA);
    const bob = await signup('bob');
    // 两人都把全部库存加入购物车
    await api('POST', '/api/cart', { token, body: { productId: camera.id, quantity: camera.stock } });
    await api('POST', '/api/cart', { token: bob.token, body: { productId: camera.id, quantity: camera.stock } });

    // 数量不能改到超过库存
    const bobItem = cartItemId(bob.user.id, camera.id);
    const overStock = await api('PATCH', `/api/cart/items/${bobItem}`, {
      token: bob.token,
      body: { quantity: camera.stock + 1 },
    });
    assert.equal(overStock.status, 409);

    const aliceItem = cartItemId(alice.user.id, camera.id);
    const first = await api('POST', '/api/orders', { token, body: { cartItemIds: [aliceItem], receiver: RECEIVER } });
    assert.equal(first.status, 200, first.body.message);
    const second = await api('POST', '/api/orders', { token: bob.token, body: { cartItemIds: [bobItem], receiver: RECEIVER } });
    assert.equal(second.status, 409);
    assert.match(second.body.message, /库存不足/);

    assert.equal(stockOf(CAMERA).stock, 0);
    const bobCart = await api('GET', '/api/cart', { token: bob.token });
    assert.deepEqual(bobCart.body.data.items.map((item) => item.productId), [camera.id]);
    // 售罄的商品仍在购物车，但不可结算
    assert.equal(bobCart.body.data.items[0].available, false);
    assert.equal(bobCart.body.data.totalCount, 0);
  });

  await t.test('越权：不能查看或操作他人的订单，也不能用他人的购物车项下单', async () => {
    await api('POST', '/api/cart', { token, body: { productId: stockOf(NUTS).id, quantity: 1 } });
    const mallory = await signup('mallory');

    assert.equal((await api('GET', `/api/orders/${order.id}`, { token: mallory.token })).status, 404);
    assert.equal((await api('POST', `/api/orders/${order.id}/cancel`, { token: mallory.token })).status, 404);

    const hijack = await api('POST', '/api/orders', {
      token: mallory.token,
      body: { cartItemIds: [cartItemId(alice.user.id, stockOf(NUTS).id)], receiver: RECEIVER },
    });
    assert.equal(hijack.status, 400);
  });

  await t.test('收货信息不完整或未选择商品时下单失败', async () => {
    const cartItemIds = [cartItemId(alice.user.id, stockOf(NUTS).id)];
    const badPhone = await api('POST', '/api/orders', {
      token,
      body: { cartItemIds, receiver: { ...RECEIVER, phone: '123' } },
    });
    assert.equal(badPhone.status, 400);
    const shortAddress = await api('POST', '/api/orders', {
      token,
      body: { cartItemIds, receiver: { ...RECEIVER, address: '北京' } },
    });
    assert.equal(shortAddress.status, 400);
    assert.equal((await api('POST', '/api/orders', { token, body: { cartItemIds: [], receiver: RECEIVER } })).status, 400);
  });

  await t.test('清空购物车', async () => {
    const { body } = await api('DELETE', '/api/cart', { token });
    assert.deepEqual(body.data.items, []);
    assert.equal(body.data.totalCount, 0);
  });
});

test('协议层：未知接口与非法请求体', async () => {
  const notFound = await api('GET', '/api/not-exists');
  assert.equal(notFound.status, 404);
  assert.equal(notFound.body.code, 404);

  // 登录后访问模块内的未知路径，同样返回 404 而不是被鉴权拦截
  const { token } = await signup('dave');
  assert.equal((await api('GET', '/api/cart/unknown', { token })).status, 404);
  assert.equal((await api('GET', '/api/orders/abc', { token })).status, 404);

  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(res.status, 400);
  assert.equal((await res.json()).message, '请求体不是合法的 JSON');
});

test('唯一索引冲突可被识别', () => {
  assert.throws(
    () => run("INSERT INTO users (username, passwordHash, nickname, createdAt) VALUES ('demo', 'x', 'x', 'x')"),
    isUniqueViolation,
  );
});
