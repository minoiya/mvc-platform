import { body, type ValidationChain } from 'express-validator';

export interface SignUpBody {
  username: string;
  password: string;
  fullName: string;
}

export interface SignInBody {
  identity: string;
  password: string;
}

export interface SignOutBody {
  refreshToken: string;
}

export interface ForgotPasswordBody {
  identity: string;
}

export interface ResetPasswordBody {
  resetToken: string;
  newPassword: string;
  newPasswordConfirm: string;
}

export interface OtpVerificationBody {
  otp: string;
}

export function signUpValidation(): ValidationChain[] {
  return [
    body('username')
      .notEmpty()
      .withMessage('This field is required')
      .isString()
      .withMessage('This field must be a string'),

    body('password')
      .notEmpty()
      .withMessage('This field is required')
      .isString()
      .withMessage('This field must be a string'),

    body('fullName')
      .notEmpty()
      .withMessage('This field is required')
      .isString()
      .withMessage('This field must be a string'),
  ];
}

export function signInValidation(): ValidationChain[] {
  return [
    body('identity')
      .notEmpty()
      .withMessage('This field is required')
      .isString()
      .withMessage('This field must be a string'),

    body('password')
      .notEmpty()
      .withMessage('This field is required')
      .isString()
      .withMessage('This field must be a string'),
  ];
}

export function signOutValidation(): ValidationChain[] {
  return [
    body('refreshToken')
      .notEmpty()
      .withMessage('This field is required')
      .isString()
      .withMessage('This field must be a string'),
  ];
}

export function forgotPasswordValidation(): ValidationChain[] {
  return [
    body('identity')
      .trim()
      .notEmpty()
      .withMessage('This field is required')
      .isString()
      .withMessage('This field must be a string'),
  ];
}

export function resetPasswordValidation(): ValidationChain[] {
  return [
    body('resetToken').notEmpty().withMessage('This field is required').isString(),
    body('newPassword').isString().isLength({ min: 8 }).withMessage('Minimum 8 characters'),
    body('newPasswordConfirm')
      .custom((value, { req }) => value === req.body.newPassword)
      .withMessage('Password confirmation does not match'),
  ];
}

export function otpVerificationValidation(): ValidationChain[] {
  return [
    body('otp').notEmpty().withMessage('This field is required').isString().withMessage('This field must be a string'),
  ];
}
