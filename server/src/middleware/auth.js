import { ApiError } from '../utils/http.js';
import { verifyToken } from '../utils/token.js';

/** 解析 Authorization: Bearer <token>，并把当前用户挂到 req.user */
export function requireAuth(req, _res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new ApiError(401, '请先登录');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, '登录已失效，请重新登录');
  }
  req.user = { id: payload.id };
  next();
}
