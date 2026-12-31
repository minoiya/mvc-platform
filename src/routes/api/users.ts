import { Router } from 'express';
import * as userController from '#controllers/api/user';
import { requireAdmin, requireAuth } from '#middlewares/auth';
import { validateRequest } from '#middlewares/validate';
import {
  createUserValidation,
  setUserRoleValidation,
  updateProfileValidation,
  userIdParamValidation,
} from '#validators/user';

const router = Router();

router.get('/', requireAuth, requireAdmin, userController.usersDataTable);
router.post('/', requireAuth, requireAdmin, createUserValidation, validateRequest, userController.createUser);
router.get('/profile/:userId', requireAuth, userIdParamValidation, validateRequest, userController.viewProfile);
router.patch('/profile/:userId', requireAuth, updateProfileValidation, validateRequest, userController.updateProfile);
router.patch(
  '/:userId/role',
  requireAuth,
  requireAdmin,
  setUserRoleValidation,
  validateRequest,
  userController.updateRole
);
router.delete(
  '/profile/:userId',
  requireAuth,
  requireAdmin,
  userIdParamValidation,
  validateRequest,
  userController.deleteUser
);

export default router;
