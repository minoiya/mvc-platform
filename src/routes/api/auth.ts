import { Router } from 'express';
import * as authController from '#controllers/api/auth';
import { validateRequest } from '#middlewares/validate';
import {
  forgotPasswordValidation,
  otpVerificationValidation,
  refreshTokenValidation,
  resetPasswordValidation,
  signInValidation,
  signOutValidation,
  signUpValidation,
} from '#validators/auth';

const router = Router();

router.post('/sign-up', signUpValidation, validateRequest, authController.signUp);
router.post('/sign-in', signInValidation, validateRequest, authController.signIn);
router.post('/sign-out', signOutValidation, validateRequest, authController.signOut);
router.post('/forgot-password', forgotPasswordValidation, validateRequest, authController.forgotPassword);
router.post('/reset-password', resetPasswordValidation, validateRequest, authController.resetPassword);
router.post('/otp-verification', otpVerificationValidation, validateRequest, authController.otpVerification);
router.post('/refresh', refreshTokenValidation, validateRequest, authController.refreshToken);

export default router;
