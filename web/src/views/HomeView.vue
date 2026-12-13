<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';
import { productApi } from '../api';
import ProductCard from '../components/ProductCard.vue';

const PAGE_SIZE = 12;
const route = useRoute();
const router = useRouter();

const categories = ref([]);
const list = ref([]);
const total = ref(0);
const loading = ref(true);
// 请求序号，连续切换筛选时只采纳最后一次请求的结果
let latest = 0;

const keyword = computed(() => (typeof route.query.keyword === 'string' ? route.query.keyword : ''));
const categoryId = computed(() => Number(route.query.categoryId) || 0);
const sort = computed(() => (typeof route.query.sort === 'string' ? route.query.sort : 'new'));
const page = computed(() => Number(route.query.page) || 1);

// 筛选条件全部放在 URL 上：刷新、分享、前进后退都能还原列表状态
function updateQuery(patch) {
  router.push({ name: 'home', query: { ...route.query, ...patch } });
}

watch(
  [keyword, categoryId, sort, page],
  async () => {
    const seq = ++latest;
    loading.value = true;
    try {
      const data = await productApi.list({
        keyword: keyword.value,
        categoryId: categoryId.value,
        sort: sort.value,
        page: page.value,
        pageSize: PAGE_SIZE,
      });
      if (seq === latest) {
        list.value = data.list;
        total.value = data.total;
      }
    } catch (err) {
      ElMessage.error(err.message);
    } finally {
      if (seq === latest) loading.value = false;
    }
  },
  { immediate: true },
);

productApi.categories().then(
  (data) => {
    categories.value = data;
  },
  (err) => ElMessage.error(err.message),
);
</script>

<template>
  <div class="container">
    <!-- 搜索时收起横幅，让结果更靠上 -->
    <section v-if="!keyword" class="hero">
      <div class="hero-text">
        <h1>精选好物<br />焕新每一天</h1>
        <p>数码、家电、美妆、食品，一站式严选</p>
      </div>
      <div class="hero-art" aria-hidden="true">
        <span class="tile tile-1">🎧</span>
        <span class="tile tile-2">💻</span>
        <span class="tile tile-3">☕</span>
      </div>
    </section>

    <div class="categories">
      <button
        class="chip"
        :class="{ active: !categoryId }"
        type="button"
        @click="updateQuery({ categoryId: undefined, page: undefined })"
      >
        全部
      </button>
      <button
        v-for="item in categories"
        :key="item.id"
        class="chip"
        :class="{ active: categoryId === item.id }"
        type="button"
        @click="updateQuery({ categoryId: String(item.id), page: undefined })"
      >
        {{ item.name }}
      </button>
    </div>

    <div class="sorts">
      <span class="result">
        {{ keyword ? `“${keyword}”的搜索结果` : '全部商品' }} · {{ total }} 件
      </span>
      <div class="sort-buttons">
        <button
          class="sort"
          :class="{ active: sort === 'new' }"
          type="button"
          @click="updateQuery({ sort: undefined, page: undefined })"
        >
          最新上架
        </button>
        <button class="sort" :class="{ active: sort === 'sales' }" type="button" @click="updateQuery({ sort: 'sales', page: undefined })">
          销量优先
        </button>
        <button
          class="sort"
          :class="{ active: sort.startsWith('price') }"
          type="button"
          @click="updateQuery({ sort: sort === 'priceAsc' ? 'priceDesc' : 'priceAsc', page: undefined })"
        >
          价格
          <span class="arrows">
            <el-icon :size="12" :class="{ on: sort === 'priceAsc' }"><CaretTop /></el-icon>
            <el-icon :size="12" :class="{ on: sort === 'priceDesc' }"><CaretBottom /></el-icon>
          </span>
        </button>
      </div>
    </div>

    <div v-if="loading" class="grid" aria-busy="true">
      <div v-for="n in 8" :key="n" class="skeleton">
        <el-skeleton animated>
          <template #template>
            <el-skeleton-item variant="image" class="skeleton-image" />
            <el-skeleton-item variant="h3" style="width: 70%; margin-top: 16px" />
            <el-skeleton-item variant="text" style="width: 40%; margin-top: 12px" />
          </template>
        </el-skeleton>
      </div>
    </div>

    <div v-else-if="list.length" class="grid">
      <ProductCard v-for="product in list" :key="product.id" :product="product" />
    </div>

    <div v-else class="card empty">
      <el-empty description="没有找到相关商品，换个关键词试试">
        <el-button
          type="primary"
          @click="updateQuery({ keyword: undefined, categoryId: undefined, sort: undefined, page: undefined })"
        >
          查看全部商品
        </el-button>
      </el-empty>
    </div>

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
  </div>
</template>

<style scoped>
.hero {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 280px;
  margin-bottom: 24px;
  padding: 48px 56px;
  overflow: hidden;
  border-radius: 20px;
  background:
    radial-gradient(120% 140% at 85% 0%, #4b5bd8 0%, transparent 55%),
    linear-gradient(120deg, #1c2033 0%, #2a2f52 100%);
  color: #fff;
}

.hero-text {
  position: relative;
  z-index: 1;
}

.hero h1 {
  font-size: 44px;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 2px;
}

.hero p {
  margin-top: 16px;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.72);
}

.hero::after {
  content: '';
  position: absolute;
  right: 40px;
  top: -130px;
  width: 440px;
  height: 440px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 50%;
}

.tile {
  position: absolute;
  right: 0;
  bottom: 0;
  display: grid;
  place-items: center;
  border-radius: 28px;
  font-size: 64px;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.35);
}

.tile-1 {
  right: 330px;
  top: 48px;
  width: 124px;
  height: 124px;
  transform: rotate(-8deg);
  background: linear-gradient(135deg, #6a8dff, #9b6bff);
}

.tile-2 {
  right: 120px;
  top: 68px;
  width: 176px;
  height: 176px;
  transform: rotate(6deg);
  background: linear-gradient(135deg, #ff8a65, #ff5e7e);
}

.tile-3 {
  right: 250px;
  bottom: 26px;
  width: 108px;
  height: 108px;
  transform: rotate(10deg);
  background: linear-gradient(135deg, #f6d365, #fda085);
}

.categories {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  overflow-x: auto;
  /* 窄屏下横向滚动，但不显示滚动条 */
  scrollbar-width: none;
}

.categories::-webkit-scrollbar {
  display: none;
}

.chip {
  flex-shrink: 0;
  padding: 7px 18px;
  border: 1px solid var(--color-line);
  border-radius: 999px;
  background: #fff;
  color: var(--color-text);
  font-size: 14px;
  cursor: pointer;
  transition: all 0.15s;
}

.chip:hover {
  color: var(--color-ink);
  border-color: #c9cbd1;
}

.chip.active {
  background: var(--color-ink);
  border-color: var(--color-ink);
  color: #fff;
}

.sorts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-bottom: 16px;
}

.result {
  color: var(--color-muted);
}

.sort-buttons {
  display: flex;
  gap: 4px;
}

.sort {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 4px 12px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--color-text);
  font-size: 14px;
  white-space: nowrap;
  cursor: pointer;
}

.sort:hover,
.sort.active {
  color: var(--color-ink);
  font-weight: 500;
}

.arrows {
  display: inline-flex;
  flex-direction: column;
  line-height: 1;
}

.arrows .el-icon {
  color: #c9cbd1;
}

.arrows .el-icon.on {
  color: var(--color-ink);
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
  gap: 16px;
}

.skeleton {
  padding-bottom: 16px;
  overflow: hidden;
  border-radius: var(--radius);
  background: #fff;
  border: 1px solid var(--color-line);
}

.skeleton-image {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 0;
}

.empty {
  padding: 48px 0;
}

.pagination {
  display: flex;
  justify-content: center;
  margin-top: 32px;
}

@media (max-width: 760px) {
  .hero {
    min-height: 200px;
    padding: 28px 24px;
  }

  /* 文案占左侧，装饰块收窄到右侧，避免压住文字 */
  .hero-text {
    max-width: 56%;
  }

  .hero h1 {
    font-size: 26px;
    letter-spacing: 1px;
  }

  .hero p {
    margin-top: 10px;
    font-size: 14px;
  }

  .hero::after {
    right: -120px;
    top: -60px;
    width: 320px;
    height: 320px;
  }

  .tile {
    font-size: 44px;
    border-radius: 18px;
  }

  .tile-1 {
    right: 100px;
    top: 18px;
    width: 72px;
    height: 72px;
  }

  .tile-2 {
    right: 10px;
    top: 50px;
    width: 112px;
    height: 112px;
  }

  .tile-3 {
    display: none;
  }

  .sort-buttons {
    flex: 1 1 100%;
    justify-content: space-between;
  }
}

@media (max-width: 560px) {
  .grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}
</style>
