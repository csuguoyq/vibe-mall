/** 携带 HTTP 状态码的业务异常，由统一错误处理中间件转成响应 */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** 统一成功响应：{ code: 0, message: 'ok', data } */
export function success(res, data = null) {
  return res.json({ code: 0, message: 'ok', data });
}
