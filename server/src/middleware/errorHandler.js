import { ApiError } from '../utils/http.js';

// 请求体解析器的错误类型 → 面向用户的提示
const BODY_PARSE_MESSAGES = {
  'entity.parse.failed': '请求体不是合法的 JSON',
  'entity.too.large': '请求体过大',
};

/** 统一错误响应：{ code: 与 HTTP 状态码一致, message } */
export function errorHandler(err, _req, res, next) {
  if (res.headersSent) return next(err);

  const status = err.status ?? 500;
  if (status >= 500) console.error(err);

  const message = status < 500 ? (BODY_PARSE_MESSAGES[err.type] ?? err.message) : '服务器开小差了，请稍后再试';
  res.status(status).json({ code: status, message });
}
