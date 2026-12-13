<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
});
</script>

<template>
  <div class="auth">
    <div class="auth-card card">
      <img class="logo" src="/logo.svg" alt="Vibe 商城" />
      <h1>{{ title }}</h1>
      <p class="subtitle">{{ subtitle }}</p>
      <slot />
    </div>
  </div>
</template>

<style scoped>
.auth {
  display: flex;
  justify-content: center;
  padding: 24px 0 48px;
}

.auth-card {
  width: 100%;
  max-width: 420px;
  padding: 40px 40px 32px;
}

.logo {
  width: 44px;
  height: 44px;
  margin-bottom: 20px;
}

h1 {
  font-size: 24px;
  font-weight: 700;
}

.subtitle {
  margin-top: 6px;
  font-size: 14px;
  color: var(--color-text);
}
</style>
