import { body, type ValidationChain } from 'express-validator';

export const refreshTokenValidation: ValidationChain[] = [
  body('refreshToken')
    .notEmpty()
    .withMessage('This field is required')
    .isString()
    .withMessage('This field must be a string'),
];

export const signUpValidation: ValidationChain[] = [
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

export const signInValidation: ValidationChain[] = [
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

export const signOutValidation: ValidationChain[] = [
  body('refreshToken')
    .notEmpty()
    .withMessage('This field is required')
    .isString()
    .withMessage('This field must be a string'),
];

export const forgotPasswordValidation: ValidationChain[] = [
  body('identity')
    .trim()
    .notEmpty()
    .withMessage('This field is required')
    .isString()
    .withMessage('This field must be a string'),
];

export const resetPasswordValidation: ValidationChain[] = [
  body('resetToken').notEmpty().withMessage('This field is required').isString(),
  body('newPassword').isString().isLength({ min: 8 }).withMessage('Minimum 8 characters'),
  body('newPasswordConfirm')
    .custom((value, { req }) => value === req.body.newPassword)
    .withMessage('Password confirmation does not match'),
];

export const otpVerificationValidation: ValidationChain[] = [
  body('otp').notEmpty().withMessage('This field is required').isString().withMessage('This field must be a string'),
];
