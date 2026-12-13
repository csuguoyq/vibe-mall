<script setup>
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { productApi } from '../api';
import { useCartStore } from '../stores/cart';
import { splitPrice } from '../utils/format';

const props = defineProps({
  id: { type: String, required: true },
});

const router = useRouter();
const cartStore = useCartStore();

const product = ref(null);
const notFound = ref(false);
const quantity = ref(1);
const submitting = ref(false);

const price = computed(() => splitPrice(product.value?.price ?? 0));
const soldOut = computed(() => !product.value?.stock);
const purchasable = computed(() => product.value?.status === 'on_sale' && !soldOut.value);

watch(
  () => props.id,
  async (id) => {
    product.value = null;
    notFound.value = false;
    quantity.value = 1;
    try {
      product.value = await productApi.detail(id);
    } catch (err) {
      if (err.status === 404) notFound.value = true;
      else ElMessage.error(err.message);
    }
  },
  { immediate: true },
);

async function addToCart() {
  submitting.value = true;
  try {
    await cartStore.add(product.value.id, quantity.value);
    ElMessage.success('已加入购物车');
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    submitting.value = false;
  }
}

/** 立即购买：加入购物车后，直接带着这一件商品进入结算页 */
async function buyNow() {
  submitting.value = true;
  try {
    const cart = await cartStore.add(product.value.id, quantity.value);
    const item = cart.items.find((entry) => entry.productId === product.value.id);
    router.push({ name: 'checkout', query: { items: String(item.id) } });
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="container">
    <nav class="breadcrumb">
      <RouterLink :to="{ name: 'home' }">首页</RouterLink>
      <template v-if="product">
        <span class="sep" aria-hidden="true">/</span>
        <RouterLink :to="{ name: 'home', query: { categoryId: String(product.categoryId) } }">
          {{ product.categoryName }}
        </RouterLink>
      </template>
      <span class="sep" aria-hidden="true">/</span>
      <span class="current">{{ product?.name ?? '商品详情' }}</span>
    </nav>

    <div v-if="product" class="detail card">
      <img class="cover" :src="product.cover" :alt="product.name" />
      <div class="info">
        <h1>{{ product.name }}</h1>
        <p class="subtitle">{{ product.subtitle }}</p>

        <div class="price-panel">
          <div class="price-row">
            <span class="label">价格</span>
            <span class="price main">
              <small>¥</small>{{ price.yuan }}<small>.{{ price.fen }}</small>
            </span>
            <span v-if="!purchasable" class="off-tag">{{ soldOut ? '已售罄' : '已下架' }}</span>
          </div>
          <div class="stats">
            <span>销量 <b>{{ product.sales }}</b></span>
            <span>库存 <b>{{ product.stock }}</b></span>
            <span>运费 <b>免运费</b></span>
          </div>
        </div>

        <div class="quantity-row">
          <span class="label">数量</span>
          <el-input-number
            v-model="quantity"
            :min="1"
            :max="Math.max(Math.min(product.stock, 99), 1)"
            :disabled="!purchasable"
          />
        </div>

        <div class="actions">
          <el-button type="primary" size="large" :loading="submitting" :disabled="!purchasable" @click="addToCart">
            加入购物车
          </el-button>
          <el-button size="large" :disabled="!purchasable || submitting" @click="buyNow">立即购买</el-button>
        </div>

        <ul class="services">
          <li><el-icon><CircleCheck /></el-icon>正品保障</li>
          <li><el-icon><CircleCheck /></el-icon>七天无理由</li>
          <li><el-icon><CircleCheck /></el-icon>极速发货</li>
        </ul>
      </div>
    </div>

    <section v-if="product" class="card section">
      <h2>商品详情</h2>
      <p class="description">{{ product.description }}</p>
    </section>

    <div v-if="notFound" class="card section">
      <el-empty description="商品不存在">
        <el-button type="primary" @click="router.push({ name: 'home' })">回首页</el-button>
      </el-empty>
    </div>
  </div>
</template>

<style scoped>
.breadcrumb {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 13px;
  color: var(--color-muted);
}

.breadcrumb a:hover {
  color: var(--color-ink);
}

.sep {
  color: #c9cbd1;
}

.current {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.detail {
  display: grid;
  grid-template-columns: minmax(0, 460px) 1fr;
  gap: 40px;
  padding: 32px;
}

.cover {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 12px;
}

.info h1 {
  font-size: 24px;
  font-weight: 600;
  line-height: 1.4;
}

.subtitle {
  margin-top: 8px;
  font-size: 14px;
  color: var(--color-text);
}

.price-panel {
  margin-top: 20px;
  padding: 16px 20px;
  border-radius: 10px;
  background: var(--color-price-bg);
}

.price-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.label {
  font-size: 14px;
  color: var(--color-muted);
}

.price.main {
  font-size: 32px;
}

.price.main small {
  font-size: 18px;
}

.off-tag {
  padding: 0 8px;
  border-radius: 4px;
  background: #f2f3f5;
  color: var(--color-muted);
  font-size: 12px;
  line-height: 20px;
}

.stats {
  display: flex;
  gap: 24px;
  margin-top: 8px;
  font-size: 13px;
  color: var(--color-muted);
}

.stats b {
  color: var(--color-text);
  font-weight: 500;
}

.quantity-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 20px;
}

.actions {
  display: flex;
  gap: 12px;
  margin-top: 28px;
}

.actions .el-button {
  min-width: 140px;
}

.services {
  display: flex;
  gap: 20px;
  margin: 24px 0 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  color: var(--color-muted);
}

.services li {
  display: flex;
  align-items: center;
  gap: 4px;
}

.services .el-icon {
  color: #15803d;
}

.section {
  margin-top: 16px;
  padding: 24px 32px 32px;
}

.section h2 {
  margin-bottom: 16px;
  font-size: 18px;
  font-weight: 600;
}

.description {
  font-size: 14px;
  line-height: 2;
  color: var(--color-text);
  white-space: pre-line;
}

@media (max-width: 860px) {
  .detail {
    grid-template-columns: 1fr;
    gap: 24px;
    padding: 20px;
  }

  .info h1 {
    font-size: 20px;
  }
}
</style>
