import { defineStore } from 'pinia';
import { cartApi } from '../api';
import { getToken } from '../api/token';

// 请求序号，用于丢弃乱序到达的旧响应
let pending = 0;

export const useCartStore = defineStore('cart', {
  state: () => ({
    items: [],
    // 是否已从服务端加载过
    loaded: false,
  }),
  getters: {
    // 角标数量只统计可购买的商品
    totalCount: (state) => state.items.reduce((sum, item) => sum + (item.available ? item.quantity : 0), 0),
  },
  actions: {
    async fetch() {
      if (!getToken()) {
        this.reset();
        return undefined;
      }
      return this.mutate(() => cartApi.get());
    },
    add(productId, quantity) {
      return this.mutate(() => cartApi.add(productId, quantity));
    },
    update(itemId, quantity) {
      return this.mutate(() => cartApi.update(itemId, quantity));
    },
    remove(itemId) {
      return this.mutate(() => cartApi.remove(itemId));
    },
    clear() {
      return this.mutate(() => cartApi.clear());
    },
    /**
     * 每个接口都返回完整购物车。连续操作时响应可能乱序到达，
     * 只采纳最后一次请求的结果，避免旧数据覆盖新数据。
     */
    async mutate(requestFn) {
      const seq = ++pending;
      const cart = await requestFn();
      if (seq === pending) this.items = cart.items;
      this.loaded = true;
      return cart;
    },
    reset() {
      pending += 1;
      this.items = [];
      this.loaded = false;
    },
  },
});
