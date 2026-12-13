import { useRoute, useRouter } from 'vue-router';

/**
 * 登录、注册成功后的跳转：回到来源页面。
 * 只接受站内路径，避免被用作跳转到外部站点。
 */
export function useAuthRedirect() {
  const route = useRoute();
  const router = useRouter();
  const redirect = route.query.redirect;
  const isInternal = typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//');

  return () => router.replace(isInternal ? redirect : '/');
}
