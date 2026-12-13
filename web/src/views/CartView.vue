<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { useCartStore } from '../stores/cart';
import { formatPrice } from '../utils/format';

const router = useRouter();
const cartStore = useCartStore();

const loading = ref(true);
// 记录被手动取消勾选的商品；新加入的商品默认选中
const unselected = ref(new Set());

const items = computed(() => cartStore.items);
const availableItems = computed(() => items.value.filter((item) => item.available));
const selectedItems = computed(() => availableItems.value.filter((item) => !unselected.value.has(item.id)));
// 金额按当前数量实时计算：修改数量后立刻更新，不必等待接口返回
const amountOf = (item) => item.price * item.quantity;
const selectedCount = computed(() => selectedItems.value.reduce((sum, item) => sum + item.quantity, 0));
const selectedAmount = computed(() => selectedItems.value.reduce((sum, item) => sum + amountOf(item), 0));
const allSelected = computed(
  () => availableItems.value.length > 0 && selectedItems.value.length === availableItems.value.length,
);

onMounted(async () => {
  try {
    await cartStore.fetch();
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    loading.value = false;
  }
});

function toggleAll() {
  unselected.value = allSelected.value ? new Set(availableItems.value.map((item) => item.id)) : new Set();
}

function toggleOne(id) {
  if (unselected.value.has(id)) unselected.value.delete(id);
  else unselected.value.add(id);
}

async function changeQuantity(item, quantity) {
  try {
    await cartStore.update(item.id, quantity);
  } catch (err) {
    ElMessage.error(err.message);
    // 修改失败（如库存不足）时以服务端数据为准
    await cartStore.fetch().catch(() => {});
  }
}

async function remove(item) {
  try {
    await ElMessageBox.confirm(`确定将“${item.name}”移出购物车吗？`, '移出购物车', { type: 'warning' });
  } catch {
    return;
  }
  try {
    await cartStore.remove(item.id);
    unselected.value.delete(item.id);
  } catch (err) {
    ElMessage.error(err.message);
  }
}

async function clear() {
  try {
    await ElMessageBox.confirm('确定清空购物车吗？', '清空购物车', { type: 'warning' });
  } catch {
    return;
  }
  try {
    await cartStore.clear();
    unselected.value = new Set();
  } catch (err) {
    ElMessage.error(err.message);
  }
}

function checkout() {
  router.push({ name: 'checkout', query: { items: selectedItems.value.map((item) => item.id).join(',') } });
}
</script>

<template>
  <div class="container">
    <h1 class="page-title">购物车</h1>

    <div v-if="loading" class="card state" v-loading="true"></div>

    <div v-else-if="!items.length" class="card state">
      <el-empty description="购物车还是空的">
        <el-button type="primary" @click="router.push({ name: 'home' })">去逛逛</el-button>
      </el-empty>
    </div>

    <template v-else>
      <div class="card list">
        <div class="row head">
          <div class="col-check">
            <el-checkbox :model-value="allSelected" :indeterminate="selectedItems.length > 0 && !allSelected" @change="toggleAll">
              全选
            </el-checkbox>
          </div>
          <div class="col-product">商品信息</div>
          <div class="col-price">单价</div>
          <div class="col-quantity">数量</div>
          <div class="col-subtotal">小计</div>
          <div class="col-action">
            <el-button link type="danger" @click="clear">清空</el-button>
          </div>
        </div>

        <div v-for="item in items" :key="item.id" class="row" :class="{ unavailable: !item.available }">
          <div class="col-check">
            <el-checkbox
              :model-value="item.available && !unselected.has(item.id)"
              :disabled="!item.available"
              @change="toggleOne(item.id)"
            />
          </div>

          <div class="col-product">
            <RouterLink :to="{ name: 'product', params: { id: item.productId } }" class="product">
              <img :src="item.cover" :alt="item.name" />
              <div>
                <p class="name">{{ item.name }}</p>
                <p class="subtitle">{{ item.subtitle }}</p>
              </div>
            </RouterLink>
            <!-- 窄屏下不显示右侧各列，单价、数量、小计收进这一行 -->
            <div class="compact-meta">
              <span>¥{{ formatPrice(item.price) }}</span>
              <el-input-number
                v-model="item.quantity"
                :min="1"
                :max="Math.max(Math.min(item.stock, 99), 1)"
                :disabled="!item.available"
                size="small"
                @change="(value) => changeQuantity(item, value)"
              />
              <span class="price">¥{{ formatPrice(amountOf(item)) }}</span>
            </div>
          </div>

          <div class="col-price">¥{{ formatPrice(item.price) }}</div>
          <div class="col-quantity">
            <el-input-number
              v-model="item.quantity"
              :min="1"
              :max="Math.max(Math.min(item.stock, 99), 1)"
              :disabled="!item.available"
              size="small"
              @change="(value) => changeQuantity(item, value)"
            />
          </div>
          <div class="col-subtotal price">¥{{ formatPrice(amountOf(item)) }}</div>
          <div class="col-action">
            <el-button link @click="remove(item)">删除</el-button>
          </div>
          <span v-if="!item.available" class="off-tag">{{ item.stock === 0 ? '已售罄' : '已下架' }}</span>
        </div>
      </div>

      <div class="bar card">
        <el-checkbox
          class="bar-all"
          :model-value="allSelected"
          :indeterminate="selectedItems.length > 0 && !allSelected"
          @change="toggleAll"
        >
          全选
        </el-checkbox>
        <span class="summary bar-count">已选 <b>{{ selectedCount }}</b> 件</span>
        <el-button class="bar-clear" link type="danger" @click="clear">清空</el-button>
        <span class="spacer"></span>
        <span class="summary bar-total">
          合计 <span class="price total">¥{{ formatPrice(selectedAmount) }}</span>
        </span>
        <el-button
          class="bar-submit"
          type="primary"
          size="large"
          :disabled="!selectedItems.length"
          @click="checkout"
        >
          去结算{{ selectedCount ? `（${selectedCount}）` : '' }}
        </el-button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.state {
  margin-top: 16px;
  padding: 40px 0;
}

.state[v-loading] {
  height: 240px;
}

.list {
  margin-top: 16px;
  padding: 0 24px;
}

.row {
  position: relative;
  display: grid;
  grid-template-columns: 72px minmax(0, 1fr) 110px 150px 110px 56px;
  align-items: center;
  gap: 8px;
  padding: 16px 0;
  border-bottom: 1px solid #f2f3f5;
}

.row:last-child {
  border-bottom: 0;
}

.head {
  padding: 12px 0;
  color: var(--color-muted);
  font-size: 13px;
}

/* 不可购买的商品整行变暗，但保留"删除"可用的视觉提示 */
.row.unavailable > *:not(.off-tag):not(.col-action) {
  opacity: 0.45;
}

.off-tag {
  position: absolute;
  top: 50%;
  left: 104px;
  translate: 0 -50%;
  padding: 2px 10px;
  border-radius: 6px;
  background: rgba(31, 35, 41, 0.78);
  color: #fff;
  font-size: 12px;
  pointer-events: none;
}

.product {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;
}

.product img {
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  border-radius: 10px;
  border: 1px solid var(--color-line);
}

.name {
  font-size: 14px;
  font-weight: 500;
}

.name:hover {
  text-decoration: underline;
}

.subtitle {
  margin-top: 2px;
  font-size: 12px;
  color: var(--color-muted);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.col-price,
.col-subtotal {
  font-variant-numeric: tabular-nums;
}

/* 仅窄屏使用的元素 */
.compact-meta,
.bar-clear {
  display: none;
}

.bar {
  position: sticky;
  bottom: 16px;
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
  padding: 12px 24px;
  box-shadow: var(--shadow-card);
}

.spacer {
  flex: 1;
}

.summary {
  color: var(--color-text);
}

.summary b {
  color: var(--color-ink);
}

.price.total {
  font-size: 22px;
}

@media (max-width: 700px) {
  .list {
    padding: 0 16px;
  }

  .head,
  .spacer {
    display: none;
  }

  .row {
    grid-template-columns: auto minmax(0, 1fr) auto;
    grid-template-areas: "check product action";
  }

  .col-check {
    grid-area: check;
  }

  .col-product {
    grid-area: product;
  }

  .col-action {
    grid-area: action;
  }

  .col-price,
  .col-quantity,
  .col-subtotal {
    display: none;
  }

  .compact-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 12px;
    padding-left: 80px;
    font-size: 13px;
    font-variant-numeric: tabular-nums;
  }

  .off-tag {
    left: 40px;
  }

  .bar {
    display: grid;
    grid-template-columns: auto auto 1fr auto;
    grid-template-areas:
      "all count clear total"
      "submit submit submit submit";
    gap: 10px 12px;
    bottom: 8px;
    padding: 12px 16px;
  }

  .bar-all {
    grid-area: all;
  }

  .bar-count {
    grid-area: count;
  }

  .bar-clear {
    display: inline-flex;
    grid-area: clear;
    justify-self: start;
  }

  .bar-total {
    grid-area: total;
    justify-self: end;
  }

  .bar-submit {
    grid-area: submit;
    width: 100%;
  }
}
</style>
