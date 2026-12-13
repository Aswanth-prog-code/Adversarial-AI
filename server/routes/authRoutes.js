import { Router } from 'express';
import {
  currentSession,
  forgotPassword,
  login,
  logout,
  refresh,
  register,
  resetPassword
} from '../controllers/authController.js';
import { authenticateUser } from '../middleware/authenticateUser.js';

export function createAuthRoutes(authenticate = authenticateUser) {
  const router = Router();
  router.post('/register', register);
  router.post('/login', login);
  router.post('/refresh', refresh);
  router.post('/logout', logout);
  router.post('/forgot-password', forgotPassword);
  router.post('/reset-password', resetPassword);
  router.get('/session', authenticate, currentSession);
  return router;
}

export default createAuthRoutes();
