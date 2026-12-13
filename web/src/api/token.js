const TOKEN_KEY = 'vibe-mall-token';

/** 登录凭证持久化在 localStorage，刷新页面后仍然有效 */
export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
};
