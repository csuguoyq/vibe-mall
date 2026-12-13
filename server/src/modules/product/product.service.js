import { all, get } from '../../db/index.js';

// 排序白名单：只有这里定义的片段允许拼接进 SQL
const SORTS = {
  new: 'createdAt DESC, id DESC',
  sales: 'sales DESC, id DESC',
  priceAsc: 'price ASC, id DESC',
  priceDesc: 'price DESC, id DESC',
};

/** 商品搜索（keyword LIKE 需转义通配符） */
function escapeLike(keyword) {
  return keyword.replace(/[\\%_]/g, (char) => `\\${char}`);
}

/** 分页查询在售商品，支持关键词、分类筛选与排序 */
export function listProducts({ keyword, categoryId, sort, page, pageSize }) {
  const conditions = ["status = 'on_sale'"];
  const params = [];

  if (keyword) {
    conditions.push("name LIKE ? ESCAPE '\\'");
    params.push(`%${escapeLike(keyword)}%`);
  }
  if (categoryId) {
    conditions.push('categoryId = ?');
    params.push(categoryId);
  }

  const where = `FROM products WHERE ${conditions.join(' AND ')}`;
  const { total } = get(`SELECT COUNT(*) AS total ${where}`, params);
  const list = all(
    `SELECT id, name, subtitle, price, sales, stock, cover ${where}
     ORDER BY ${SORTS[sort]} LIMIT ? OFFSET ?`,
    [...params, pageSize, (page - 1) * pageSize],
  );
  return { list, total, page, pageSize };
}

/** 商品详情（含分类名），下架商品同样返回，由前端提示 */
export function getProduct(id) {
  return get(
    `SELECT p.id, p.categoryId, c.name AS categoryName, p.name, p.subtitle, p.description,
            p.price, p.stock, p.sales, p.cover, p.status, p.createdAt
     FROM products p JOIN categories c ON c.id = p.categoryId
     WHERE p.id = ?`,
    [id],
  );
}

export function listCategories() {
  return all('SELECT id, name FROM categories ORDER BY sort, id');
}
