/** 金额以"分"为单位存储，展示时换算成元：79900 → "799.00" */
export const formatPrice = (cents) => (cents / 100).toFixed(2);

/** 拆分整数与小数部分，用于"整数大、小数小"的价格排版 */
export function splitPrice(cents) {
  const [yuan, fen] = formatPrice(cents).split('.');
  return { yuan, fen };
}

/** ISO 时间 → 本地时间：2026/12/12 21:30:15 */
export const formatTime = (iso) => (iso ? new Date(iso).toLocaleString('zh-CN', { hour12: false }) : '-');
