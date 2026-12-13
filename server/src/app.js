import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { serverDir } from './config.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRouter } from './routes/api.js';
import { ApiError } from './utils/http.js';

// 前端构建产物目录（pnpm build 后生成）
const webDist = path.join(serverDir, '..', 'web', 'dist');

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', apiRouter);
  // 未匹配到的接口统一返回 JSON 404
  app.use('/api', (_req, _res, next) => next(new ApiError(404, '接口不存在')));

  // 托管前端构建产物；页面地址回退到 index.html，交给前端路由处理
  if (fs.existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^\/(?!api\/).*/, (req, res, next) => {
      // 带扩展名的路径属于静态资源，找不到时按 404 处理
      if (path.extname(req.path)) return next();
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
