import { body, param, type ValidationChain } from 'express-validator';

export const userIdParamValidation: ValidationChain[] = [
  param('userId').trim().notEmpty().withMessage('userId is required').isString(),
];

export const createUserValidation: ValidationChain[] = [
  body('username').trim().notEmpty().isString().isLength({ min: 3, max: 32 }),
  body('fullName').trim().notEmpty().isString().isLength({ min: 1, max: 120 }),
  body('password').isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

export const updateProfileValidation: ValidationChain[] = [
  ...userIdParamValidation,
  body('fullName').optional().trim().notEmpty().isString().isLength({ min: 1, max: 120 }),
];

export const setUserRoleValidation: ValidationChain[] = [
  ...userIdParamValidation,
  body('isAdmin').isBoolean().withMessage('isAdmin must be a boolean').toBoolean(),
];
