import { ApiError } from './http.js';

/**
 * 按规则校验请求体并提取字段。
 * rules 形如 { 字段名: [断言函数, 错误提示] }，任一字段不通过即抛出 400。
 */
export function pick(body, rules) {
  const result = {};
  for (const [field, [test, message]] of Object.entries(rules)) {
    const value = body?.[field];
    if (!test(value)) throw new ApiError(400, message);
    result[field] = value;
  }
  return result;
}

/** 首尾空白不计后长度在 [min, max] 内的字符串 */
export const isText = (value, min, max) =>
  typeof value === 'string' && value.trim().length >= min && value.trim().length <= max;

export const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isId = (value) => Number.isInteger(value) && value > 0;

/** 单个商品的购买数量上限 99 件 */
export const isQuantity = (value) => Number.isInteger(value) && value >= 1 && value <= 99;

/** 解析查询参数中的整数；无法解析时取 fallback，越界时收敛到 [min, max] */
export function intParam(value, fallback, min = 1, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(value);
  if (!Number.isInteger(n)) return fallback;
  return Math.min(Math.max(n, min), max);
}
