import { createApp } from 'vue';
import { createPinia } from 'pinia';
import ElementPlus from 'element-plus';
import zhCn from 'element-plus/es/locale/lang/zh-cn';
import {
  ArrowDown,
  CaretBottom,
  CaretTop,
  CircleCheck,
  CircleClose,
  InfoFilled,
  Search,
  ShoppingCart,
  Van,
  Wallet,
} from '@element-plus/icons-vue';
import 'element-plus/dist/index.css';
import App from './App.vue';
import router from './router';
import { setUnauthorizedHandler } from './api/request';
import { useUserStore } from './stores/user';
import './styles/main.css';

const app = createApp(App);

// 全局注册页面中用到的图标，模板中可直接使用 <el-icon><ShoppingCart /></el-icon>
const icons = { ArrowDown, CaretBottom, CaretTop, CircleCheck, CircleClose, InfoFilled, Search, ShoppingCart, Van, Wallet };
for (const [name, icon] of Object.entries(icons)) {
  app.component(name, icon);
}

// 接口返回 401 时：清理本地登录态，并把需要登录的页面带回登录页
setUnauthorizedHandler(async () => {
  useUserStore().logout();
  const current = router.currentRoute.value;
  // 登录、注册页上的 401 表示"账号或密码错误"，不属于登录失效，无需跳转
  if (!current.meta.guestOnly) {
    await router.push({ name: 'login', query: { redirect: current.fullPath } });
  }
});

app.use(createPinia()).use(router).use(ElementPlus, { locale: zhCn }).mount('#app');
