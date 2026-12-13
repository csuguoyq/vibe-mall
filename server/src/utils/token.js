import jwt from 'jsonwebtoken';
import { config } from '../config.js';

/** 签发登录凭证，载荷只放用户 id */
export function signToken(userId) {
  return jwt.sign({ id: userId }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

/** 校验并解析凭证，无效或过期时抛错 */
export function verifyToken(token) {
  return jwt.verify(token, config.jwtSecret);
}
