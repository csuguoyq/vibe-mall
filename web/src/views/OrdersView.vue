<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import OrderItems from '../components/OrderItems.vue';
import OrderStatusTag from '../components/OrderStatusTag.vue';
import { orderApi } from '../api';
import { ORDER_STATUS_TABS, amountLabelOf } from '../constants/order';
import { runOrderAction } from '../composables/useOrderActions';
import { formatPrice, formatTime } from '../utils/format';

const PAGE_SIZE = 10;
const route = useRoute();
const router = useRouter();

const orders = ref([]);
const total = ref(0);
const loading = ref(true);
// 正在执行支付、取消等操作的订单 id，用于按钮的 loading 态
const busyId = ref(null);

const status = computed(() => (typeof route.query.status === 'string' ? route.query.status : ''));
const page = computed(() => Number(route.query.page) || 1);

function updateQuery(patch) {
  router.push({ name: 'orders', query: { ...route.query, ...patch } });
}

watch(
  [status, page],
  async () => {
    loading.value = true;
    try {
      const data = await orderApi.list({ status: status.value, page: page.value, pageSize: PAGE_SIZE });
      orders.value = data.list;
      total.value = data.total;
    } catch (err) {
      ElMessage.error(err.message);
    } finally {
      loading.value = false;
    }
  },
  { immediate: true },
);

const countItems = (order) => order.items.reduce((sum, item) => sum + item.quantity, 0);
const goDetail = (order) => router.push({ name: 'order', params: { id: order.id } });

async function act(type, order) {
  busyId.value = order.id;
  try {
    const updated = await runOrderAction(type, order);
    // 用接口返回的最新订单原位替换，列表顺序保持不变
    if (updated) orders.value = orders.value.map((item) => (item.id === order.id ? updated : item));
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    busyId.value = null;
  }
}
</script>

<template>
  <div class="container">
    <h1 class="page-title">我的订单</h1>

    <div class="tabs">
      <button
        v-for="tab in ORDER_STATUS_TABS"
        :key="tab.value"
        class="tab"
        :class="{ active: status === tab.value }"
        type="button"
        @click="updateQuery({ status: tab.value || undefined, page: undefined })"
      >
        {{ tab.label }}
      </button>
    </div>

    <div v-if="loading" class="card state" v-loading="true"></div>

    <div v-else-if="!orders.length" class="card state">
      <el-empty description="暂无相关订单">
        <el-button type="primary" @click="router.push({ name: 'home' })">去逛逛</el-button>
      </el-empty>
    </div>

    <template v-else>
      <article v-for="order in orders" :key="order.id" class="card order">
        <header class="order-head" @click="goDetail(order)">
          <span class="time">{{ formatTime(order.createdAt) }}</span>
          <span class="no">订单号 {{ order.id }}</span>
          <span class="spacer"></span>
          <OrderStatusTag :status="order.status" />
        </header>

        <div class="order-body" @click="goDetail(order)">
          <OrderItems :items="order.items" />
        </div>

        <footer class="order-foot">
          <span class="count">共 {{ countItems(order) }} 件商品</span>
          <span class="amount">
            {{ amountLabelOf(order.status) }}
            <span class="price">¥{{ formatPrice(order.totalAmount) }}</span>
          </span>
          <span class="spacer"></span>
          <template v-if="order.status === 'PENDING_PAYMENT'">
            <el-button :disabled="busyId === order.id" @click="act('cancel', order)">取消订单</el-button>
            <el-button type="primary" :loading="busyId === order.id" @click="act('pay', order)">立即支付</el-button>
          </template>
          <el-button
            v-else-if="order.status === 'SHIPPED'"
            type="primary"
            :loading="busyId === order.id"
            @click="act('confirm', order)"
          >
            确认收货
          </el-button>
          <el-button link @click="goDetail(order)">订单详情</el-button>
        </footer>
      </article>

      <div v-if="total > PAGE_SIZE" class="pagination">
        <el-pagination
          background
          layout="prev, pager, next"
          :total="total"
          :page-size="PAGE_SIZE"
          :current-page="page"
          @current-change="(next) => updateQuery({ page: next > 1 ? String(next) : undefined })"
        />
      </div>
    </template>
  </div>
</template>

<style scoped>
.tabs {
  display: flex;
  margin: 16px 0;
  overflow-x: auto;
  border-bottom: 1px solid var(--color-line);
  /* 窄屏下横向滑动，不显示滚动条 */
  scrollbar-width: none;
}

.tabs::-webkit-scrollbar {
  display: none;
}

.tab {
  position: relative;
  flex-shrink: 0;
  padding: 8px 16px 12px;
  border: 0;
  background: none;
  color: var(--color-text);
  font-size: 15px;
  white-space: nowrap;
  cursor: pointer;
}

.tab:hover {
  color: var(--color-ink);
}

.tab.active {
  color: var(--color-ink);
  font-weight: 600;
}

.tab.active::after {
  content: '';
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: -1px;
  height: 2px;
  border-radius: 1px;
  background: var(--color-ink);
}

.state {
  padding: 40px 0;
}

.state[v-loading] {
  height: 240px;
}

.order {
  margin-bottom: 16px;
  padding: 0 24px 16px;
}

.order-head,
.order-body {
  cursor: pointer;
}

.order-head {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid #f2f3f5;
  font-size: 13px;
  color: var(--color-muted);
}

.spacer {
  flex: 1;
}

.order-body {
  padding: 20px 0;
}

.order-foot {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 12px;
  border-top: 1px solid #f2f3f5;
}

.count {
  font-size: 13px;
  color: var(--color-muted);
}

.amount {
  font-size: 13px;
  color: var(--color-text);
}

.amount .price {
  font-size: 16px;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
</style>
