import { createApp } from './app.js';
import { config } from './config.js';
import { seedDemoData } from './db/seed.js';

// 首次启动时写入演示商品与演示账号
if (seedDemoData()) {
  console.log('已初始化演示数据，演示账号：demo / demo123456');
}

createApp().listen(config.port, () => {
  console.log(`服务已启动：http://localhost:${config.port}`);
});
