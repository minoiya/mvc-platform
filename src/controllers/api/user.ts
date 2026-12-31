import type { Request, Response } from 'express';
import { matchedData } from 'express-validator';
import type { ApiError, ApiSuccess } from '#contracts/common';
import type {
  CreateUserRequest,
  SetUserAdminRequest,
  UpdateUserProfileRequest,
  UserIdParams,
  UserProfile,
} from '#contracts/user';
import * as defaultUserService from '#services/user';

const sortableColumns = new Map<string, 'username' | 'fullName' | 'isAdmin' | 'createdAt'>([
  ['0', 'username'],
  ['1', 'fullName'],
  ['2', 'isAdmin'],
]);

function getUserService(req: Request): typeof defaultUserService {
  return req.app.locals.services?.userService ?? defaultUserService;
}

function canAccessUser(req: Request, targetUserId: string): boolean {
  if (!req.user) return false;
  return req.user.isAdmin || req.user.id === targetUserId;
}

export async function getUsers(req: Request, res: Response): Promise<Response> {
  const users = await getUserService(req).listUsers();

  const payload: ApiSuccess<UserProfile[]> = {
    success: true,
    data: users,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export async function usersDataTable(req: Request, res: Response): Promise<Response> {
  const draw = Number(req.query.draw ?? 1);
  const start = Number(req.query.start ?? 0);
  const length = Number(req.query.length ?? 10);

  const searchObj = req.query.search as { value?: string } | undefined;
  const search = typeof searchObj?.value === 'string' ? searchObj.value.trim() : '';

  const orderArr = req.query.order as Array<{ column?: string; dir?: string }> | undefined;
  const firstOrder = Array.isArray(orderArr) ? orderArr[0] : undefined;
  const orderBy = firstOrder?.column ? sortableColumns.get(String(firstOrder.column)) : 'createdAt';
  const orderDir = firstOrder?.dir === 'asc' ? 'asc' : 'desc';

  const result = await getUserService(req).listUsersDataTable({
    draw: Number.isFinite(draw) ? draw : 1,
    start: Number.isFinite(start) ? start : 0,
    length: Number.isFinite(length) ? length : 10,
    search: search || undefined,
    orderBy,
    orderDir,
  });

  return res.json(result);
}

export async function createUser(req: Request, res: Response): Promise<Response> {
  const body = matchedData<CreateUserRequest>(req, { locations: ['body'] });
  const user = await getUserService(req).createUser(body);

  const payload: ApiSuccess<UserProfile> = {
    success: true,
    data: user,
    meta: { requestId: req.requestId },
  };

  return res.status(201).json(payload);
}

export async function viewProfile(req: Request, res: Response): Promise<Response> {
  const { userId } = matchedData<UserIdParams>(req, { locations: ['params'] });

  if (!canAccessUser(req, userId)) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'You are not allowed to view this profile',
      },
      requestId: req.requestId,
    };

    return res.status(403).json(errorPayload);
  }

  const user = await getUserService(req).getUserById(userId);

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

export async function updateProfile(req: Request, res: Response): Promise<Response> {
  const { userId } = matchedData<UserIdParams>(req, { locations: ['params'] });

  if (!canAccessUser(req, userId)) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'FORBIDDEN',
        message: 'You are not allowed to update this profile',
      },
      requestId: req.requestId,
    };

    return res.status(403).json(errorPayload);
  }

  const body = matchedData<UpdateUserProfileRequest>(req, { locations: ['body'] });
  const updated = await getUserService(req).updateUser(userId, body);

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

export async function updateRole(req: Request, res: Response): Promise<Response> {
  const { userId } = matchedData<UserIdParams>(req, { locations: ['params'] });
  const { isAdmin } = matchedData<SetUserAdminRequest>(req, { locations: ['body'] });

  const result = await getUserService(req).setUserAdmin(userId, isAdmin);

  if (result === 'LAST_ADMIN') {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'LAST_ADMIN',
        message: 'Cannot remove admin privilege from the last remaining admin',
      },
      requestId: req.requestId,
    };

    return res.status(409).json(errorPayload);
  }

  if (!result) {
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
    data: result,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export async function deleteUser(req: Request, res: Response): Promise<Response> {
  const { userId } = matchedData<UserIdParams>(req, { locations: ['params'] });
  const deleted = await getUserService(req).deleteUser(userId);

  if (deleted === 'LAST_ADMIN') {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'LAST_ADMIN',
        message: 'Cannot delete the last remaining admin',
      },
      requestId: req.requestId,
    };

    return res.status(409).json(errorPayload);
  }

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
