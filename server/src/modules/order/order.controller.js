import { success, ApiError } from '../../utils/http.js';
import { pick, isText, isPlainObject, isId, intParam } from '../../utils/validate.js';
import * as orderService from './order.service.js';

export function create(req, res) {
  const { cartItemIds, receiver, remark } = pick(req.body, {
    cartItemIds: [(v) => Array.isArray(v) && v.length > 0 && v.length <= 99 && v.every(isId), '请选择要结算的商品'],
    receiver: [isPlainObject, '请填写收货信息'],
    remark: [(v) => v === undefined || isText(v, 0, 200), '备注最多 200 个字符'],
  });
  const { name, phone, address } = pick(receiver, {
    name: [(v) => isText(v, 1, 20), '收货人姓名需为 1-20 个字符'],
    phone: [(v) => typeof v === 'string' && /^1\d{10}$/.test(v), '请填写正确的 11 位手机号'],
    address: [(v) => isText(v, 5, 100), '收货地址需为 5-100 个字符'],
  });

  success(
    res,
    orderService.createOrder(req.user.id, {
      cartItemIds,
      receiverName: name.trim(),
      receiverPhone: phone,
      receiverAddress: address.trim(),
      remark: remark?.trim() ?? '',
    }),
  );
}

export function list(req, res) {
  const { status } = req.query;
  if (status && !orderService.ORDER_STATUSES.includes(status)) throw new ApiError(400, '订单状态参数有误');

  success(
    res,
    orderService.listOrders(req.user.id, {
      status: status || undefined,
      page: intParam(req.query.page, 1),
      pageSize: intParam(req.query.pageSize, 10, 1, 50),
    }),
  );
}

export function show(req, res) {
  success(res, orderService.getOrder(req.user.id, Number(req.params.id)));
}

export function pay(req, res) {
  success(res, orderService.payOrder(req.user.id, Number(req.params.id)));
}

export function cancel(req, res) {
  success(res, orderService.cancelOrder(req.user.id, Number(req.params.id)));
}

export function confirm(req, res) {
  success(res, orderService.confirmOrder(req.user.id, Number(req.params.id)));
}
