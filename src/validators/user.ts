import { body, param, type ValidationChain } from 'express-validator';

export function userIdParamValidation(): ValidationChain[] {
  return [param('userId').trim().notEmpty().withMessage('userId is required').isString()];
}

export function createUserValidation(): ValidationChain[] {
  return [
    body('username').trim().notEmpty().isString().isLength({ min: 3, max: 32 }),
    body('fullName').trim().notEmpty().isString().isLength({ min: 1, max: 120 }),
  ];
}

export function updateProfileValidation(): ValidationChain[] {
  return [
    ...userIdParamValidation(),
    body('fullName').optional().trim().notEmpty().isString().isLength({ min: 1, max: 120 }),
  ];
}
