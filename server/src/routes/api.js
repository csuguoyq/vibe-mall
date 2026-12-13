import express from 'express';
import userRoutes from '../modules/user/user.routes.js';
import productRoutes from '../modules/product/product.routes.js';
import cartRoutes from '../modules/cart/cart.routes.js';
import orderRoutes from '../modules/order/order.routes.js';

/** 业务路由，统一挂在 /api 下，每个模块一个路由文件 */
export const apiRouter = express.Router();

apiRouter.use('/auth', userRoutes);
apiRouter.use(productRoutes);
apiRouter.use('/cart', cartRoutes);
apiRouter.use('/orders', orderRoutes);
