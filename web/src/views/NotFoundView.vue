<script setup>
import { useRouter } from 'vue-router';

const router = useRouter();
</script>

<template>
  <div class="card state">
    <el-empty description="页面不存在或已被移除">
      <el-button type="primary" @click="router.replace({ name: 'home' })">回首页</el-button>
    </el-empty>
  </div>
</template>

<style scoped>
.state {
  padding: 64px 0;
}
</style>
