import type { RouteArea } from '#middlewares/common';
import type * as defaultAuthService from '#services/auth';
import type * as defaultUserService from '#services/user';

export interface AuthUser {
  id: string;
  isAdmin: boolean;
  username: string;
  fullName?: string;
}

export interface AppServices {
  authService: typeof defaultAuthService;
  userService: typeof defaultUserService;
}

declare global {
  namespace Express {
    interface Request {
      routeArea?: RouteArea;
      requestId: string;
      user?: AuthUser;
    }

    interface Locals {
      services?: AppServices;
      adminBasePath?: string;
      currentUser?: AuthUser;
    }
  }
}

export {};
