import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    // 开发时把接口请求转发到后端服务，前后端同源，无需处理跨域
    proxy: { '/api': 'http://127.0.0.1:3000' },
  },
});
