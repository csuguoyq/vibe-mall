import { request } from './request';

// 用户
export const authApi = {
  register: (data) => request('/auth/register', { method: 'POST', body: data }),
  login: (data) => request('/auth/login', { method: 'POST', body: data }),
  me: () => request('/auth/me').then((data) => data.user),
};

// 商品
export const productApi = {
  list: (params) => request('/products', { params }),
  detail: (id) => request(`/products/${id}`),
  categories: () => request('/categories'),
};

// 购物车：每个接口都返回完整购物车
export const cartApi = {
  get: () => request('/cart'),
  add: (productId, quantity) => request('/cart', { method: 'POST', body: { productId, quantity } }),
  update: (itemId, quantity) => request(`/cart/items/${itemId}`, { method: 'PATCH', body: { quantity } }),
  remove: (itemId) => request(`/cart/items/${itemId}`, { method: 'DELETE' }),
  clear: () => request('/cart', { method: 'DELETE' }),
};

// 订单
export const orderApi = {
  list: (params) => request('/orders', { params }),
  detail: (id) => request(`/orders/${id}`),
  create: (data) => request('/orders', { method: 'POST', body: data }),
  pay: (id) => request(`/orders/${id}/pay`, { method: 'POST' }),
  cancel: (id) => request(`/orders/${id}/cancel`, { method: 'POST' }),
  confirm: (id) => request(`/orders/${id}/confirm`, { method: 'POST' }),
};
