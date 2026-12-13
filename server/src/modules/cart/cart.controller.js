import { success } from '../../utils/http.js';
import { pick, isId, isQuantity } from '../../utils/validate.js';
import * as cartService from './cart.service.js';

const QUANTITY_RULE = [isQuantity, '商品数量需为 1-99 的整数'];

export function show(req, res) {
  success(res, cartService.getCart(req.user.id));
}

export function add(req, res) {
  const { productId, quantity } = pick(req.body, {
    productId: [isId, '商品参数有误'],
    quantity: QUANTITY_RULE,
  });
  success(res, cartService.addToCart(req.user.id, productId, quantity));
}

export function update(req, res) {
  const { quantity } = pick(req.body, { quantity: QUANTITY_RULE });
  success(res, cartService.updateQuantity(req.user.id, Number(req.params.id), quantity));
}

export function remove(req, res) {
  success(res, cartService.removeItem(req.user.id, Number(req.params.id)));
}

export function clear(req, res) {
  success(res, cartService.clearCart(req.user.id));
}
