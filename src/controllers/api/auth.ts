import type { Request, Response } from 'express';
import { matchedData } from 'express-validator';
import { cookieDomain, isProduction } from '#config/env';
import { jwtAccessExpiresInSeconds, jwtRefreshExpiresInSeconds } from '#config/security';
import type {
  AuthSessionResponse,
  ForgotPasswordRequest,
  OtpVerificationRequest,
  RefreshTokenRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignUpRequest,
} from '#contracts/auth';
import type { ApiError, ApiSuccess } from '#contracts/common';
import type { UserProfile } from '#contracts/user';
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from '#middlewares/auth';
import * as defaultAuthService from '#services/auth';
import { parseCookies } from '#utils/cookies';

function getAuthService(req: Request): typeof defaultAuthService {
  return req.app.locals.services?.authService ?? defaultAuthService;
}

function setAuthCookies(res: Response, session: AuthSessionResponse): void {
  const baseOptions = {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax' as const,
    path: '/',
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  };

  res.cookie(ACCESS_TOKEN_COOKIE, session.accessToken, {
    ...baseOptions,
    maxAge: jwtAccessExpiresInSeconds * 1000,
  });

  res.cookie(REFRESH_TOKEN_COOKIE, session.refreshToken, {
    ...baseOptions,
    maxAge: jwtRefreshExpiresInSeconds * 1000,
  });
}

function clearAuthCookies(res: Response): void {
  const options = {
    path: '/',
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  };

  res.clearCookie(ACCESS_TOKEN_COOKIE, options);
  res.clearCookie(REFRESH_TOKEN_COOKIE, options);
}

function extractRefreshToken(req: Request): string | undefined {
  const cookies = parseCookies(req.get('cookie'));
  const cookieToken = cookies.get(REFRESH_TOKEN_COOKIE);
  const body = matchedData<Partial<RefreshTokenRequest>>(req, { locations: ['body'] });
  return cookieToken || body.refreshToken;
}

export async function signUp(req: Request, res: Response): Promise<Response> {
  const body = matchedData<SignUpRequest>(req, { locations: ['body'] });
  const user = await getAuthService(req).signUp(body);

  const payload: ApiSuccess<{ user: UserProfile }> = {
    success: true,
    data: { user },
    meta: { requestId: req.requestId },
  };

  return res.status(201).json(payload);
}

export async function signIn(req: Request, res: Response): Promise<Response> {
  const body = matchedData<SignInRequest>(req, { locations: ['body'] });
  const session = await getAuthService(req).signIn(body);

  if (!session) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid username or password',
      },
      requestId: req.requestId,
    };

    return res.status(401).json(errorPayload);
  }

  setAuthCookies(res, session);

  const payload: ApiSuccess<AuthSessionResponse> = {
    success: true,
    data: session,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export async function signOut(req: Request, res: Response): Promise<Response> {
  const refreshToken = extractRefreshToken(req);

  let revoked = false;
  if (refreshToken) {
    const result = await getAuthService(req).signOut({ refreshToken });
    revoked = result.revoked;
  }

  clearAuthCookies(res);

  const payload: ApiSuccess<{ revoked: boolean }> = {
    success: true,
    data: { revoked },
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export async function forgotPassword(req: Request, res: Response): Promise<Response> {
  const body = matchedData<ForgotPasswordRequest>(req, { locations: ['body'] });
  const result = await getAuthService(req).forgotPassword(body);

  const payload: ApiSuccess<{ requested: boolean }> = {
    success: true,
    data: result,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export async function resetPassword(req: Request, res: Response): Promise<Response> {
  const body = matchedData<ResetPasswordRequest>(req, { locations: ['body'] });
  const result = await getAuthService(req).resetPassword(body);

  if (!result.reset) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'INVALID_RESET_TOKEN',
        message: 'Reset token is invalid or expired',
      },
      requestId: req.requestId,
    };

    return res.status(400).json(errorPayload);
  }

  const payload: ApiSuccess<{ reset: boolean }> = {
    success: true,
    data: result,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export async function otpVerification(req: Request, res: Response): Promise<Response> {
  const body = matchedData<OtpVerificationRequest>(req, { locations: ['body'] });
  const result = await getAuthService(req).verifyOtp(body);

  if (!result.verified) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'INVALID_OTP',
        message: 'OTP code is invalid or expired',
      },
      requestId: req.requestId,
    };

    return res.status(400).json(errorPayload);
  }

  const payload: ApiSuccess<{ verified: boolean }> = {
    success: true,
    data: result,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export async function refreshToken(req: Request, res: Response): Promise<Response> {
  const token = extractRefreshToken(req);

  if (!token) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is missing',
      },
      requestId: req.requestId,
    };

    return res.status(401).json(errorPayload);
  }

  const session = await getAuthService(req).refreshSession({ refreshToken: token });

  if (!session) {
    const errorPayload: ApiError = {
      success: false,
      error: {
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Refresh token is invalid, expired, or revoked',
      },
      requestId: req.requestId,
    };

    return res.status(401).json(errorPayload);
  }

  setAuthCookies(res, session);

  const payload: ApiSuccess<AuthSessionResponse> = {
    success: true,
    data: session,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}
