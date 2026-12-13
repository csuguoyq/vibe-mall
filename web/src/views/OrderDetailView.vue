<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import OrderItems from '../components/OrderItems.vue';
import OrderStatusTag from '../components/OrderStatusTag.vue';
import { orderApi } from '../api';
import { statusOf, amountLabelOf } from '../constants/order';
import { runOrderAction } from '../composables/useOrderActions';
import { formatPrice, formatTime } from '../utils/format';

const props = defineProps({
  id: { type: String, required: true },
});

const route = useRoute();
const router = useRouter();

const order = ref(null);
const notFound = ref(false);
const loading = ref(true);
const busy = ref(false);

const meta = computed(() => statusOf(order.value?.status));
const itemCount = computed(() => (order.value?.items ?? []).reduce((sum, item) => sum + item.quantity, 0));
// 刚下单跳转过来时给出成功提示，订单状态变化后不再显示
const justCreated = ref(route.query.created === '1');

watch(
  () => props.id,
  async (id) => {
    loading.value = true;
    notFound.value = false;
    try {
      order.value = await orderApi.detail(id);
    } catch (err) {
      if (err.status === 404) notFound.value = true;
      else ElMessage.error(err.message);
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

async function act(type) {
  busy.value = true;
  try {
    const updated = await runOrderAction(type, order.value);
    if (updated) {
      order.value = updated;
      justCreated.value = false;
    }
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="container">
    <nav class="breadcrumb">
      <RouterLink :to="{ name: 'orders' }">我的订单</RouterLink>
      <span class="sep" aria-hidden="true">/</span>
      <span class="current">订单详情</span>
    </nav>

    <div v-if="loading" class="card state" v-loading="true"></div>

    <div v-else-if="notFound" class="card state">
      <el-empty description="订单不存在">
        <el-button type="primary" @click="router.replace({ name: 'orders' })">返回订单列表</el-button>
      </el-empty>
    </div>

    <template v-else>
      <section class="card status-card" :class="`tone-${meta.tone}`">
        <span class="status-icon">
          <el-icon :size="28"><component :is="meta.icon" /></el-icon>
        </span>
        <div class="status-text">
          <div class="status-line">
            <span class="status-label">{{ meta.label }}</span>
            <span v-if="justCreated" class="created-tip">订单提交成功</span>
          </div>
          <p>{{ meta.hint }}</p>
        </div>
        <div class="status-actions">
          <template v-if="order.status === 'PENDING_PAYMENT'">
            <el-button :disabled="busy" @click="act('cancel')">取消订单</el-button>
            <el-button type="primary" :loading="busy" @click="act('pay')">立即支付</el-button>
          </template>
          <el-button v-else-if="order.status === 'SHIPPED'" type="primary" :loading="busy" @click="act('confirm')">
            确认收货
          </el-button>
        </div>
      </section>

      <section class="card section">
        <h2>收货信息</h2>
        <p class="receiver">
          {{ order.receiverName }}
          <span>{{ order.receiverPhone }}</span>
        </p>
        <p class="address">{{ order.receiverAddress }}</p>
        <p v-if="order.remark" class="remark">备注：{{ order.remark }}</p>
      </section>

      <section class="card section">
        <h2>商品清单</h2>
        <OrderItems :items="order.items" />
        <div class="amount">
          <span class="amount-meta">共 {{ itemCount }} 件 · 免运费</span>
          <span class="amount-main">
            {{ amountLabelOf(order.status) }}
            <span class="price">¥{{ formatPrice(order.totalAmount) }}</span>
          </span>
        </div>
      </section>

      <section class="card section">
        <h2>订单信息</h2>
        <dl class="info">
          <div>
            <dt>订单号</dt>
            <dd>{{ order.id }}</dd>
          </div>
          <div>
            <dt>下单时间</dt>
            <dd>{{ formatTime(order.createdAt) }}</dd>
          </div>
          <div v-if="order.paidAt">
            <dt>支付时间</dt>
            <dd>{{ formatTime(order.paidAt) }}</dd>
          </div>
          <div v-if="order.finishedAt">
            <dt>完成时间</dt>
            <dd>{{ formatTime(order.finishedAt) }}</dd>
          </div>
          <div v-if="order.cancelledAt">
            <dt>取消时间</dt>
            <dd>{{ formatTime(order.cancelledAt) }}</dd>
          </div>
        </dl>
      </section>
    </template>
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

.state {
  padding: 40px 0;
}

.state[v-loading] {
  height: 240px;
}

.status-card {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 28px 32px;
}

.status-icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 16px;
}

.tone-warning .status-icon {
  background: #fff7e6;
  color: #d97706;
}

.tone-primary .status-icon {
  background: #eef2ff;
  color: #4f46e5;
}

.tone-success .status-icon {
  background: #ecfdf3;
  color: #15803d;
}

.tone-info .status-icon {
  background: #f2f3f5;
  color: #646a73;
}

.status-text {
  flex: 1;
}

.status-line {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-label {
  font-size: 22px;
  font-weight: 600;
  line-height: 1.3;
}

.created-tip {
  padding: 1px 10px;
  border-radius: 999px;
  background: #ecfdf3;
  color: #15803d;
  font-size: 12px;
  line-height: 20px;
}

.status-text p {
  margin-top: 4px;
  font-size: 13px;
  color: var(--color-text);
}

.section {
  margin-top: 16px;
  padding: 24px 32px;
}

.section h2 {
  margin-bottom: 16px;
  font-size: 16px;
  font-weight: 600;
}

.receiver {
  font-size: 15px;
  font-weight: 500;
}

.receiver span {
  margin-left: 12px;
  font-weight: 400;
  color: var(--color-text);
}

.address,
.remark {
  margin-top: 4px;
  color: var(--color-text);
}

.remark {
  color: var(--color-muted);
}

.amount {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid #f2f3f5;
}

.amount-meta {
  font-size: 13px;
  color: var(--color-muted);
}

.amount-main {
  font-size: 14px;
  font-weight: 500;
}

.amount-main .price {
  font-size: 22px;
}

.info {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 8px 24px;
  margin: 0;
  font-size: 14px;
}

.info div {
  display: flex;
  gap: 16px;
}

.info dt {
  width: 64px;
  flex-shrink: 0;
  color: var(--color-muted);
}

.info dd {
  margin: 0;
}

@media (max-width: 640px) {
  .status-card {
    flex-wrap: wrap;
    padding: 20px;
  }

  .section {
    padding: 20px;
  }
}
</style>
