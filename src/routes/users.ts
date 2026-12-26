import { Router } from 'express';
import { userController } from '#controllers';
import { validateRequest } from '#middlewares/validate';
import { createUserValidation, updateProfileValidation, userIdParamValidation } from '#validators/user';

const router = Router();

router.get('/', userController.getUsers);
router.post('/', createUserValidation(), validateRequest, userController.createUser);
router.get('/profile/:userId', userIdParamValidation(), validateRequest, userController.viewProfile);
router.patch('/profile/:userId', updateProfileValidation(), validateRequest, userController.updateProfile);
router.delete('/profile/:userId', userIdParamValidation(), validateRequest, userController.deleteUser);

export default router;
