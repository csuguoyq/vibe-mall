import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** server/ 目录 */
export const serverDir = path.resolve(fileURLToPath(import.meta.url), '../..');

export const config = {
  port: Number(process.env.PORT) || 3000,
  // 生产环境务必通过 JWT_SECRET 环境变量注入，否则 Token 可被伪造
  jwtSecret: process.env.JWT_SECRET || 'vibe-mall-dev-secret',
  jwtExpiresIn: '7d',
  // SQLite 文件路径，测试时设为 :memory:
  dbFile: process.env.DB_FILE || path.join(serverDir, 'data', 'app.db'),
};
