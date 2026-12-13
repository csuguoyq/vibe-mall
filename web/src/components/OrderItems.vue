<script setup>
import { formatPrice } from '../utils/format';

defineProps({
  items: { type: Array, default: () => [] },
});
</script>

<template>
  <div class="order-items">
    <div v-for="item in items" :key="item.productId" class="order-item">
      <RouterLink :to="{ name: 'product', params: { id: item.productId } }" class="cover-link">
        <img class="cover" :src="item.cover" :alt="item.productName" />
      </RouterLink>
      <div class="body">
        <RouterLink :to="{ name: 'product', params: { id: item.productId } }" class="name">
          {{ item.productName }}
        </RouterLink>
        <p class="meta">
          <span>¥{{ formatPrice(item.price) }}</span>
          <span>× {{ item.quantity }}</span>
        </p>
      </div>
      <span class="price">¥{{ formatPrice(item.price * item.quantity) }}</span>
    </div>
  </div>
</template>

<style scoped>
.order-item {
  display: flex;
  align-items: center;
  gap: 16px;
}

.order-item + .order-item {
  margin-top: 16px;
}

.cover {
  width: 72px;
  height: 72px;
  border-radius: 10px;
  border: 1px solid var(--color-line);
}

.body {
  flex: 1;
  min-width: 0;
}

.name {
  font-size: 14px;
  font-weight: 500;
}

.name:hover {
  text-decoration: underline;
}

.meta {
  display: flex;
  gap: 12px;
  margin-top: 4px;
  font-size: 12px;
  color: var(--color-muted);
}
</style>
