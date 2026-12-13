/** 订单状态：文案、配色、图标与提示，与后端 order.service.js 中的流转保持一致 */
export const ORDER_STATUS = {
  PENDING_PAYMENT: { label: '待付款', tone: 'warning', icon: 'Wallet', hint: '订单已提交，请尽快完成支付' },
  SHIPPED: { label: '待收货', tone: 'primary', icon: 'Van', hint: '商品已发出，收到后请确认收货' },
  COMPLETED: { label: '已完成', tone: 'success', icon: 'CircleCheck', hint: '交易已完成，感谢购买' },
  CANCELLED: { label: '已取消', tone: 'info', icon: 'CircleClose', hint: '订单已取消' },
};

export const statusOf = (status) => ORDER_STATUS[status] ?? { label: status, tone: 'info', icon: 'InfoFilled', hint: '' };

/** 订单金额的叫法随状态变化：未付款、已取消的订单不能叫"实付" */
export function amountLabelOf(status) {
  if (status === 'PENDING_PAYMENT') return '应付';
  if (status === 'CANCELLED') return '订单金额';
  return '实付';
}

/** 订单列表的状态页签，空值表示全部 */
export const ORDER_STATUS_TABS = [
  { label: '全部', value: '' },
  { label: '待付款', value: 'PENDING_PAYMENT' },
  { label: '待收货', value: 'SHIPPED' },
  { label: '已完成', value: 'COMPLETED' },
  { label: '已取消', value: 'CANCELLED' },
];
