<script setup>
import { computed } from 'vue';
import { statusOf } from '../constants/order';

const props = defineProps({
  status: { type: String, required: true },
  // large 用于订单详情页的状态区
  size: { type: String, default: 'normal' },
});

const meta = computed(() => statusOf(props.status));
</script>

<template>
  <span class="status-tag" :class="[`is-${meta.tone}`, { 'is-large': size === 'large' }]">
    {{ meta.label }}
  </span>
</template>

<style scoped>
.status-tag {
  display: inline-flex;
  align-items: center;
  padding: 1px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
}

.is-large {
  padding: 3px 14px;
  font-size: 14px;
  line-height: 24px;
}

.is-warning {
  background: #fff7e6;
  color: #d97706;
}

.is-primary {
  background: #eef2ff;
  color: #4f46e5;
}

.is-success {
  background: #ecfdf3;
  color: #15803d;
}

.is-info {
  background: #f2f3f5;
  color: #646a73;
}
</style>
