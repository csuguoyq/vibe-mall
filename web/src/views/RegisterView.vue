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
const form = reactive({ username: '', nickname: '', password: '', confirmPassword: '' });
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]{3,20}$/, message: '用户名需为 3-20 位字母、数字或下划线', trigger: 'blur' },
  ],
  nickname: [{ max: 20, message: '昵称最多 20 个字符', trigger: 'blur' }],
  password: [
    { required: true, message: '请设置密码', trigger: 'blur' },
    { min: 6, max: 32, message: '密码长度需为 6-32 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (rule, value, callback) =>
        value === form.password ? callback() : callback(new Error('两次输入的密码不一致')),
      trigger: 'blur',
    },
  ],
};

async function submit() {
  if (!(await formRef.value.validate().catch(() => false))) return;

  loading.value = true;
  try {
    // 注册接口会直接返回登录态
    await userStore.register({ username: form.username, password: form.password, nickname: form.nickname });
    ElMessage.success('注册成功');
    redirect();
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <AuthCard title="创建账号" subtitle="注册 Vibe 商城，发现精选好物">
    <el-form ref="formRef" class="form" :model="form" :rules="rules" label-position="top" size="large" @submit.prevent="submit">
      <el-form-item prop="username">
        <el-input v-model="form.username" placeholder="用户名（3-20 位字母、数字或下划线）" :prefix-icon="User" />
      </el-form-item>
      <el-form-item prop="nickname">
        <el-input v-model="form.nickname" placeholder="昵称（选填，默认使用用户名）" maxlength="20" />
      </el-form-item>
      <el-form-item prop="password">
        <el-input v-model="form.password" type="password" placeholder="密码（6-32 位）" :prefix-icon="Lock" show-password />
      </el-form-item>
      <el-form-item prop="confirmPassword">
        <el-input v-model="form.confirmPassword" type="password" placeholder="确认密码" :prefix-icon="Lock" show-password />
      </el-form-item>
      <el-button type="primary" size="large" class="submit" native-type="submit" :loading="loading">注册</el-button>
    </el-form>

    <p class="switch">
      已有账号？
      <RouterLink :to="{ name: 'login', query: route.query }">直接登录</RouterLink>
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
