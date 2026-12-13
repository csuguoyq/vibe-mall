import express from 'express';
import * as productController from './product.controller.js';

const router = express.Router();

router.get('/products', productController.list);
router.get('/products/:id', productController.detail);
router.get('/categories', productController.categories);

export default router;
