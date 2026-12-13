import express from 'express';
import { requireAuth } from '../../middleware/auth.js';
import * as userController from './user.controller.js';

const router = express.Router();

router.post('/register', userController.register);
router.post('/login', userController.login);
router.get('/me', requireAuth, userController.me);

export default router;
