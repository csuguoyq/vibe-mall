import express from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as cartController from './cart.controller.js';

// 整个购物车模块都需要登录
const router = express.Router();
router.use(requireAuth);

router.get('/', cartController.show);
router.post('/', cartController.add);
router.patch('/items/:id', cartController.update);
router.delete('/items/:id', cartController.remove);
router.delete('/', cartController.clear);

export default router;
