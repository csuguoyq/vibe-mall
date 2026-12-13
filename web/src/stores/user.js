import { defineStore } from 'pinia';
import { authApi } from '../api';
import { getToken, setToken } from '../api/token';
import { useCartStore } from './cart';

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken(),
    user: null,
  }),
  getters: {
    isLoggedIn: (state) => Boolean(state.token),
    nickname: (state) => state.user?.nickname ?? '',
  },
  actions: {
    async login(form) {
      await this.setSession(await authApi.login(form));
    },
    async register(form) {
      await this.setSession(await authApi.register(form));
    },
    /** 页面刷新后用 Token 换取用户信息 */
    async restore() {
      if (!this.token || this.user) return;
      this.user = await authApi.me();
      await useCartStore().fetch();
    },
    logout() {
      this.reset();
      useCartStore().reset();
    },
    async setSession({ token, user }) {
      setToken(token);
      this.token = token;
      this.user = user;
      await useCartStore().fetch();
    },
    reset() {
      setToken(null);
      this.token = '';
      this.user = null;
    },
  },
});
