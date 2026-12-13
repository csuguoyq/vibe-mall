import { getToken, setToken } from './token';

// 登录失效时的处理，由应用在启动时注册（见 main.js），请求层本身不依赖路由和状态
let onUnauthorized = () => {};

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

/** 携带 HTTP 状态码的接口异常 */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * 请求封装：自动携带 Token，解包统一响应 { code, message, data }。
 * 登录失效（401）时交给注册的处理函数清理登录态并跳转。
 */
export async function request(path, { method = 'GET', body, params } = {}) {
  const token = getToken();
  let res;
  try {
    res = await fetch(`/api${path}${toQuery(params)}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, '网络异常，请稍后重试');
  }

  const payload = await res.json().catch(() => null);
  if (!res.ok || payload?.code !== 0) {
    if (res.status === 401) await onUnauthorized();
    throw new ApiError(res.status, payload?.message ?? '服务暂不可用，请稍后重试');
  }
  return payload.data;
}

/** 把对象转成查询串，忽略空值 */
function toQuery(params) {
  if (!params) return '';
  const search = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  );
  return search.toString() ? `?${search}` : '';
}
