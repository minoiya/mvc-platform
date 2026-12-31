import { Router } from 'express';
import authRoute from './auth.js';
import usersRoute from './users.js';

const router = Router();

router.use('/v1/auth', authRoute);
router.use('/v1/users', usersRoute);

export default router;
