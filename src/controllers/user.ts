import type { Request, Response } from 'express';
import { matchedData } from 'express-validator';
import type { ApiError, ApiSuccess } from '#contracts/common';
import type { CreateUserRequest, UpdateUserProfileRequest, UserIdParams, UserProfile } from '#contracts/user';
import * as userService from '#services/user';

export function getUsers(req: Request, res: Response): Response {
  const users = userService.listUsers();

  const payload: ApiSuccess<UserProfile[]> = {
    success: true,
    data: users,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export function createUser(req: Request, res: Response): Response {
  const body = matchedData<CreateUserRequest>(req, { locations: ['body'] });
  const user = userService.createUser(body);

  const payload: ApiSuccess<UserProfile> = {
    success: true,
    data: user,
    meta: { requestId: req.requestId },
  };

  return res.status(201).json(payload);
}

export function viewProfile(req: Request, res: Response): Response {
  const { userId } = matchedData<UserIdParams>(req, { locations: ['params'] });
  const user = userService.getUserById(userId);

  if (!user) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'USER_NOT_FOUND',
        message: `User ${userId} not found`,
      },
      requestId: req.requestId,
    };

    return res.status(404).json(errorPayload);
  }

  const payload: ApiSuccess<UserProfile> = {
    success: true,
    data: user,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export function updateProfile(req: Request, res: Response): Response {
  const { userId } = matchedData<UserIdParams>(req, { locations: ['params'] });
  const body = matchedData<UpdateUserProfileRequest>(req, { locations: ['body'] });
  const updated = userService.updateUser(userId, body);

  if (!updated) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'USER_NOT_FOUND',
        message: `User ${userId} not found`,
      },
      requestId: req.requestId,
    };

    return res.status(404).json(errorPayload);
  }

  const payload: ApiSuccess<UserProfile> = {
    success: true,
    data: updated,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export function deleteUser(req: Request, res: Response): Response {
  const { userId } = matchedData<UserIdParams>(req, { locations: ['params'] });
  const deleted = userService.deleteUser(userId);

  if (!deleted) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'USER_NOT_FOUND',
        message: `User ${userId} not found`,
      },
      requestId: req.requestId,
    };

    return res.status(404).json(errorPayload);
  }

  const payload: ApiSuccess<{ deleted: boolean; userId: string }> = {
    success: true,
    data: { deleted: true, userId },
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}
