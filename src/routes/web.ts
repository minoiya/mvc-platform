import { Router } from 'express';
import * as webController from '#controllers/web';
import { attachCurrentUser, redirectIfAuthenticated } from '#middlewares/auth';

const router = Router();

router.use(attachCurrentUser);

router.get('/', webController.home);
router.get('/auth/sign-in', redirectIfAuthenticated, webController.signInPage);
router.get('/auth/sign-up', redirectIfAuthenticated, webController.signUpPage);
router.get('/auth/forgot-password', redirectIfAuthenticated, webController.forgotPasswordPage);
router.get('/auth/reset-password', redirectIfAuthenticated, webController.resetPasswordPage);
router.get('/auth/otp-verification', redirectIfAuthenticated, webController.otpVerificationPage);

export default router;
