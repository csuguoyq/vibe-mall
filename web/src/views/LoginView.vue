<script setup>
import { reactive, ref } from 'vue';
import { useRoute } from 'vue-router';
import { ElMessage } from 'element-plus';
import { Lock, User } from '@element-plus/icons-vue';
import AuthCard from '../components/AuthCard.vue';
import { useAuthRedirect } from '../composables/useAuthRedirect';
import { useUserStore } from '../stores/user';

const route = useRoute();
const redirect = useAuthRedirect();
const userStore = useUserStore();

const formRef = ref();
const loading = ref(false);
const form = reactive({ username: '', password: '' });
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
};

async function submit() {
  if (!(await formRef.value.validate().catch(() => false))) return;

  loading.value = true;
  try {
    await userStore.login({ ...form });
    ElMessage.success('登录成功');
    redirect();
  } catch (err) {
    // 账号或密码错误时后端返回 401，这里直接展示后端给出的提示
    ElMessage.error(err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard title="欢迎回来" subtitle="登录 Vibe 商城，继续挑选好物">
    <el-form ref="formRef" class="form" :model="form" :rules="rules" label-position="top" size="large" @submit.prevent="submit">
      <el-form-item prop="username">
        <el-input v-model="form.username" placeholder="用户名" :prefix-icon="User" />
      </el-form-item>
      <el-form-item prop="password">
        <el-input v-model="form.password" type="password" placeholder="密码" :prefix-icon="Lock" show-password />
      </el-form-item>
      <el-button type="primary" size="large" class="submit" native-type="submit" :loading="loading">登录</el-button>
    </el-form>

    <p class="switch">
      还没有账号？
      <!-- 带上 redirect，注册完成后同样回到来源页面 -->
      <RouterLink :to="{ name: 'register', query: route.query }">立即注册</RouterLink>
    </p>
  </AuthCard>
</template>

<style scoped>
.form {
  margin-top: 28px;
}

.submit {
  width: 100%;
  margin-top: 4px;
}

.switch {
  margin-top: 20px;
  font-size: 14px;
  color: var(--color-text);
  text-align: center;
}

.switch a {
  margin-left: 4px;
  color: var(--color-ink);
  font-weight: 600;
  text-decoration: underline;
}
</style>
