import bcrypt from 'bcryptjs';
import { get, run, nowIso, isUniqueViolation } from '../../db/index.js';
import { ApiError } from '../../utils/http.js';

const PUBLIC_FIELDS = 'id, username, nickname, phone, createdAt';

// 任意固定字符串的哈希，仅用于用户不存在时占位
const DUMMY_HASH = bcrypt.hashSync('vibe-mall-dummy', 10);

export async function register({ username, password, nickname }) {
  if (get('SELECT 1 FROM users WHERE username = ?', [username])) {
    throw new ApiError(409, '用户名已被注册');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  try {
    const { lastInsertRowid: id } = run(
      'INSERT INTO users (username, passwordHash, nickname, createdAt) VALUES (?, ?, ?, ?)',
      [username, passwordHash, nickname, nowIso()],
    );
    return getUserById(id);
  } catch (err) {
    // 上面的查重在 await 之间可能被并发请求穿插，由唯一索引兜底
    if (isUniqueViolation(err)) throw new ApiError(409, '用户名已被注册');
    throw err;
  }
}

export async function login(username, password) {
  const user = get('SELECT * FROM users WHERE username = ?', [username]);
  // 用户不存在时同样走一次哈希比对，避免通过响应耗时判断用户名是否存在
  const matched = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matched) throw new ApiError(401, '用户名或密码错误');
  return toPublicUser(user);
}

export function getUserById(id) {
  return get(`SELECT ${PUBLIC_FIELDS} FROM users WHERE id = ?`, [id]);
}

function toPublicUser({ passwordHash, ...user }) {
  return user;
}
