<script setup>
import { computed } from 'vue';
import { splitPrice } from '../utils/format';

const props = defineProps({
  product: { type: Object, required: true },
});

const price = computed(() => splitPrice(props.product.price));
</script>

<template>
  <RouterLink :to="{ name: 'product', params: { id: product.id } }" class="product-card">
    <img class="cover" :src="product.cover" :alt="product.name" loading="lazy" />
    <div class="info">
      <h3 class="name">{{ product.name }}</h3>
      <p class="subtitle">{{ product.subtitle }}</p>
      <div class="meta">
        <span class="price">
          <small>¥</small>{{ price.yuan }}<small>.{{ price.fen }}</small>
        </span>
        <span class="sales">已售 {{ product.sales }}</span>
      </div>
    </div>
  </RouterLink>
</template>

<style scoped>
.product-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: var(--radius);
  background: #fff;
  border: 1px solid var(--color-line);
  transition: transform 0.2s, box-shadow 0.2s;
}

.product-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-card);
}

.cover {
  width: 100%;
  aspect-ratio: 1;
}

.info {
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: 4px;
  padding: 12px 14px 14px;
}

.name {
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.subtitle {
  font-size: 12px;
  color: var(--color-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
}

.price {
  font-size: 20px;
}

.price small {
  font-size: 13px;
  font-weight: 600;
}

.sales {
  font-size: 12px;
  color: var(--color-muted);
  white-space: nowrap;
}

/* 窄屏两列排布时收紧字号与留白 */
@media (max-width: 560px) {
  .info {
    gap: 2px;
    padding: 8px 10px 10px;
  }

  .name {
    font-size: 13px;
  }

  .subtitle {
    display: none;
  }

  .price {
    font-size: 16px;
  }

  .price small {
    font-size: 11px;
  }

  .sales {
    font-size: 11px;
  }
}
</style>
