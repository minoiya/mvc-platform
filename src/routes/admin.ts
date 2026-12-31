import { Router } from 'express';
import * as adminController from '#controllers/admin';
import { redirectIfAdminAuthenticated, requireAdminPage } from '#middlewares/auth';
import { setAdminBasePath } from '#middlewares/common';

const router = Router();

// Expose adminBasePath ('' for subdomain, '/admin' for path fallback) to all admin views
router.use(setAdminBasePath);

// Public admin auth pages
router.get('/auth/sign-in', redirectIfAdminAuthenticated, adminController.signIn);
router.get('/auth/forgot-password', redirectIfAdminAuthenticated, adminController.forgotPassword);
router.get('/auth/reset-password', redirectIfAdminAuthenticated, adminController.resetPassword);
router.get('/auth/otp-verification', redirectIfAdminAuthenticated, adminController.otpVerification);

// Protected admin pages
router.get('/', requireAdminPage, adminController.dashboard);
router.get('/users', requireAdminPage, adminController.userManagement);

export default router;
