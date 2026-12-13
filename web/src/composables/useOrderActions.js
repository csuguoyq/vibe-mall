import { ElMessage, ElMessageBox } from 'element-plus';
import { orderApi } from '../api';
import { formatPrice } from '../utils/format';

// 各操作的二次确认弹窗文案
const ACTIONS = {
  pay: {
    title: '模拟支付',
    message: (order) => `应付金额 ¥${formatPrice(order.totalAmount)}，确认支付吗？`,
    buttonText: '确认支付',
    tone: 'info',
    success: '支付成功',
  },
  cancel: {
    title: '取消订单',
    message: () => '取消后商品库存将退回，确定取消该订单吗？',
    buttonText: '取消订单',
    tone: 'warning',
    success: '订单已取消',
  },
  confirm: {
    title: '确认收货',
    message: () => '请确认已收到商品，确认后订单完成。',
    buttonText: '确认收货',
    tone: 'info',
    success: '确认收货成功',
  },
};

/** 支付、取消订单、确认收货：先二次确认，成功后返回接口给出的最新订单；用户放弃操作时返回 null */
export async function runOrderAction(type, order) {
  const { title, message, buttonText, tone, success } = ACTIONS[type];
  try {
    await ElMessageBox.confirm(message(order), title, { type: tone, confirmButtonText: buttonText, cancelButtonText: '再想想' });
  } catch {
    return null;
  }
  // 接口在操作成功后返回最新订单
  const updated = await orderApi[type](order.id);
  ElMessage.success(success);
  return updated;
}
