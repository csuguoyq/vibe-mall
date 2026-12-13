<script setup>
import { onMounted } from 'vue';
import AppFooter from './components/AppFooter.vue';
import AppHeader from './components/AppHeader.vue';
import { useUserStore } from './stores/user';

const userStore = useUserStore();

// 刷新页面后用本地 Token 恢复登录态；Token 失效时请求层会自动清理
onMounted(() => {
  userStore.restore().catch(() => {});
});
</script>

<template>
  <div class="layout">
    <AppHeader />
    <main class="layout-main">
      <RouterView />
    </main>
    <AppFooter />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.layout-main {
  flex: 1;
  padding: 24px 0 64px;
}
</style>
