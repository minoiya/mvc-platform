import { Router } from 'express';
import { authController } from '#controllers';
import { validateRequest } from '#middlewares/validate';
import {
  forgotPasswordValidation,
  otpVerificationValidation,
  resetPasswordValidation,
  signInValidation,
  signOutValidation,
  signUpValidation,
} from '#validators/auth';

const router = Router();

router.post('/sign-up', signUpValidation(), validateRequest, authController.signUp);
router.post('/sign-in', signInValidation(), validateRequest, authController.signIn);
router.post('/sign-out', signOutValidation(), validateRequest, authController.signOut);
router.post('/forgot-password', forgotPasswordValidation(), validateRequest, authController.forgotPassword);
router.post('/reset-password', resetPasswordValidation(), validateRequest, authController.resetPassword);
router.post('/otp-verification', otpVerificationValidation(), validateRequest, authController.otpVerification);

export default router;
