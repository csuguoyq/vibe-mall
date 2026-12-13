import { success } from '../../utils/http.js';
import { pick, isText } from '../../utils/validate.js';
import { signToken } from '../../utils/token.js';
import * as userService from './user.service.js';

export async function register(req, res) {
  const input = pick(req.body, {
    username: [(v) => typeof v === 'string' && /^[a-zA-Z0-9_]{3,20}$/.test(v), '用户名需为 3-20 位字母、数字或下划线'],
    password: [(v) => typeof v === 'string' && v.length >= 6 && v.length <= 32, '密码长度需为 6-32 位'],
    nickname: [(v) => v === undefined || isText(v, 1, 20), '昵称需为 1-20 个字符'],
  });
  const user = await userService.register({ ...input, nickname: input.nickname?.trim() || input.username });
  success(res, { token: signToken(user.id), user });
}

export async function login(req, res) {
  const { username, password } = pick(req.body, {
    username: [(v) => typeof v === 'string', '请输入用户名'],
    password: [(v) => typeof v === 'string', '请输入密码'],
  });
  const user = await userService.login(username, password);
  success(res, { token: signToken(user.id), user });
}

export function me(req, res) {
  success(res, { user: userService.getUserById(req.user.id) });
}
