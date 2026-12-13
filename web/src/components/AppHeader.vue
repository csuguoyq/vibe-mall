<script setup>
import { ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { useCartStore } from '../stores/cart';
import { useUserStore } from '../stores/user';

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const cartStore = useCartStore();

const keyword = ref(route.query.keyword ?? '');
// 在其它页面搜索、或通过分类回到首页时，让搜索框与地址栏保持一致
watch(
  () => route.query.keyword,
  (value) => {
    keyword.value = value ?? '';
  },
);

function search() {
  const word = keyword.value.trim();
  router.push({ name: 'home', query: word ? { keyword: word } : {} });
}

function handleCommand(command) {
  if (command === 'orders') router.push({ name: 'orders' });
  if (command === 'logout') {
    userStore.logout();
    ElMessage.success('已退出登录');
    router.push({ name: 'home' });
  }
}
</script>

<template>
  <header class="header">
    <div class="container header-inner">
      <RouterLink to="/" class="logo">
        <img src="/logo.svg" alt="Vibe 商城" />
        <span>Vibe 商城</span>
      </RouterLink>

      <nav class="nav">
        <RouterLink to="/" :class="{ active: route.name === 'home' }">首页</RouterLink>
        <RouterLink v-if="userStore.isLoggedIn" to="/orders" :class="{ active: route.name === 'orders' }">
          我的订单
        </RouterLink>
      </nav>

      <div class="search">
        <input
          v-model="keyword"
          class="search-input"
          type="text"
          placeholder="搜索商品，回车搜索"
          aria-label="搜索商品"
          @keyup.enter="search"
        />
        <button class="search-btn" aria-label="搜索" @click="search">
          <el-icon :size="16"><Search /></el-icon>
        </button>
      </div>

      <div class="actions">
        <RouterLink to="/cart" class="cart" :class="{ active: route.name === 'cart' }">
          <el-icon :size="20"><ShoppingCart /></el-icon>
          <span class="cart-text">购物车</span>
          <span v-if="cartStore.totalCount" class="badge">{{ cartStore.totalCount > 99 ? '99+' : cartStore.totalCount }}</span>
        </RouterLink>

        <el-dropdown v-if="userStore.isLoggedIn" @command="handleCommand">
          <button class="user" type="button" aria-label="账户菜单">
            <span class="avatar" aria-hidden="true">{{ userStore.nickname.slice(0, 1) }}</span>
            <span class="name">{{ userStore.nickname || userStore.user?.username }}</span>
            <el-icon color="#8f959e"><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="orders">我的订单</el-dropdown-item>
              <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <RouterLink v-else :to="{ name: 'login' }" class="login">登录 / 注册</RouterLink>
      </div>
    </div>
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-line);
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 24px;
  height: 64px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  font-size: 18px;
  font-weight: 700;
}

.logo img {
  width: 30px;
  height: 30px;
}

.nav {
  display: flex;
  gap: 4px;
}

.nav a {
  padding: 6px 12px;
  border-radius: 8px;
  color: var(--color-text);
  font-weight: 500;
}

.nav a:hover,
.nav a.active {
  color: var(--color-ink);
  background: #f2f3f5;
}

.search {
  display: flex;
  flex: 1;
  max-width: 460px;
  margin: 0 auto;
  padding: 4px 4px 4px 18px;
  border-radius: 999px;
  background: #f2f3f5;
  transition: box-shadow 0.2s;
}

.search:focus-within {
  background: #fff;
  box-shadow: 0 0 0 2px var(--color-ink);
}

.search-input {
  flex: 1;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  font: inherit;
  color: var(--color-ink);
}

.search-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 50%;
  background: var(--color-ink);
  color: #fff;
  cursor: pointer;
}

.search-btn:hover {
  background: #3a3f47;
}

.actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.cart {
  position: relative;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  border-radius: 8px;
  color: var(--color-text);
  font-weight: 500;
}

.cart:hover,
.cart.active {
  color: var(--color-ink);
  background: #f2f3f5;
}

.badge {
  position: absolute;
  top: -2px;
  right: 2px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--color-price);
  color: #fff;
  font-size: 11px;
  font-weight: 600;
  line-height: 18px;
  text-align: center;
}

.user {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 160px;
  padding: 4px 8px 4px 4px;
  border: 0;
  border-radius: 999px;
  background: none;
  color: var(--color-ink);
  font: inherit;
  cursor: pointer;
}

.user:hover {
  background: #f2f3f5;
}

.avatar {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: linear-gradient(135deg, #6a8dff, #9b6bff);
  color: #fff;
  font-weight: 600;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.login {
  padding: 8px 16px;
  border-radius: 8px;
  background: var(--color-ink);
  color: #fff;
  font-weight: 500;
}

.login:hover {
  background: #3a3f47;
}

@media (max-width: 760px) {
  .header-inner {
    flex-wrap: wrap;
    gap: 12px;
    height: auto;
    padding: 10px 16px;
  }

  .search {
    order: 3;
    flex-basis: 100%;
    max-width: none;
  }

  .cart-text,
  .user .name {
    display: none;
  }
}
</style>
