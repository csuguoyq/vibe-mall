<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import OrderItems from '../components/OrderItems.vue';
import { orderApi } from '../api';
import { useCartStore } from '../stores/cart';
import { formatPrice } from '../utils/format';

const route = useRoute();
const router = useRouter();
const cartStore = useCartStore();

const loading = ref(true);
const submitting = ref(false);
const formRef = ref();
const form = reactive({ name: '', phone: '', address: '', remark: '' });

const rules = {
  name: [{ required: true, message: '请填写收货人姓名', trigger: 'blur' }],
  phone: [
    { required: true, message: '请填写手机号', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '手机号格式不正确', trigger: 'blur' },
  ],
  address: [
    { required: true, message: '请填写详细地址', trigger: 'blur' },
    { min: 5, max: 100, message: '地址需为 5-100 个字符', trigger: 'blur' },
  ],
  remark: [{ max: 200, message: '备注最多 200 个字符', trigger: 'blur' }],
};

// 结算哪些商品由地址栏的 items 参数指定，来自购物车页勾选的商品或"立即购买"
const itemIds = computed(() => new Set(String(route.query.items ?? '').split(',').filter(Boolean).map(Number)));
// 购物车项与订单明细的字段名不同，统一成 OrderItems 需要的结构
const items = computed(() =>
  cartStore.items
    .filter((item) => itemIds.value.has(item.id) && item.available)
    .map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.name,
      cover: item.cover,
      price: item.price,
      quantity: item.quantity,
    })),
);
const totalCount = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0));
const totalAmount = computed(() => items.value.reduce((sum, item) => sum + item.price * item.quantity, 0));

onMounted(async () => {
  try {
    await cartStore.fetch();
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    loading.value = false;
  }
});

async function submit() {
  if (!(await formRef.value.validate().catch(() => false))) return;

  submitting.value = true;
  try {
    const order = await orderApi.create({
      cartItemIds: items.value.map((item) => item.id),
      receiver: { name: form.name.trim(), phone: form.phone, address: form.address.trim() },
      remark: form.remark.trim(),
    });
    // 用 replace 替换当前页，浏览器后退时不会再回到已结算的页面
    router.replace({ name: 'order', params: { id: order.id }, query: { created: '1' } });
    // 已结算的商品会从购物车移除，重新拉取以更新顶栏角标
    cartStore.fetch().catch(() => {});
  } catch (err) {
    ElMessage.error(err.message);
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="container">
    <h1 class="page-title">确认订单</h1>

    <div v-if="loading" class="card state" v-loading="true"></div>

    <div v-else-if="!items.length" class="card state">
      <el-empty description="没有可结算的商品">
        <el-button type="primary" @click="router.replace({ name: 'cart' })">返回购物车</el-button>
      </el-empty>
    </div>

    <div v-else class="layout">
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="card form">
        <h2>收货信息</h2>
        <div class="two-cols">
          <el-form-item label="收货人" prop="name">
            <el-input v-model="form.name" placeholder="请填写收货人姓名" maxlength="20" />
          </el-form-item>
          <el-form-item label="手机号" prop="phone">
            <el-input v-model="form.phone" placeholder="请填写 11 位手机号" maxlength="11" />
          </el-form-item>
        </div>
        <el-form-item label="详细地址" prop="address">
          <el-input
            v-model="form.address"
            type="textarea"
            :rows="3"
            placeholder="省 / 市 / 区 / 街道门牌号"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="订单备注" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="2"
            placeholder="选填，如配送时间、放置位置等"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>
      </el-form>

      <aside class="card summary">
        <h2>商品清单</h2>
        <OrderItems :items="items" />
        <dl class="totals">
          <div>
            <dt>商品件数</dt>
            <dd>{{ totalCount }} 件</dd>
          </div>
          <div>
            <dt>运费</dt>
            <dd>免运费</dd>
          </div>
          <div class="grand">
            <dt>应付总额</dt>
            <dd class="price">¥{{ formatPrice(totalAmount) }}</dd>
          </div>
        </dl>
        <el-button type="primary" size="large" class="submit" :loading="submitting" @click="submit">
          提交订单
        </el-button>
        <p class="tip">提交后请在订单页完成支付</p>
      </aside>
    </div>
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

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 400px;
  gap: 16px;
  align-items: start;
  margin-top: 16px;
}

.form,
.summary {
  padding: 24px;
}

h2 {
  margin-bottom: 20px;
  font-size: 16px;
  font-weight: 600;
}

.two-cols {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}

.summary {
  position: sticky;
  top: 88px;
}

.totals {
  margin: 20px 0;
  padding: 16px 0;
  border-top: 1px solid #f2f3f5;
  font-size: 14px;
}

.totals div {
  display: flex;
  justify-content: space-between;
  line-height: 2;
}

.totals dt {
  color: var(--color-text);
}

.totals dd {
  margin: 0;
}

.grand {
  margin-top: 8px;
  font-size: 16px;
  font-weight: 600;
}

.grand dd {
  font-size: 24px;
}

.submit {
  width: 100%;
}

.tip {
  margin-top: 10px;
  font-size: 12px;
  color: var(--color-muted);
  text-align: center;
}

@media (max-width: 960px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .summary {
    position: static;
  }
}

@media (max-width: 600px) {
  .two-cols {
    grid-template-columns: 1fr;
  }
}
</style>
