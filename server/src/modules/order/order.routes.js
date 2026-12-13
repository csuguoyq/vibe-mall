import express from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as orderController from './order.controller.js';

// 整个订单模块都需要登录
const router = express.Router();
router.use(requireAuth);

router.get('/', orderController.list);
router.post('/', orderController.create);
router.get('/:id', orderController.show);
router.post('/:id/pay', orderController.pay);
router.post('/:id/cancel', orderController.cancel);
router.post('/:id/confirm', orderController.confirm);

export default router;
