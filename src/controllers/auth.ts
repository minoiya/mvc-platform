import type { Request, Response } from 'express';
import { matchedData } from 'express-validator';
import type {
  AuthSessionResponse,
  ForgotPasswordRequest,
  OtpVerificationRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignOutRequest,
  SignUpRequest,
} from '#contracts/auth';
import type { ApiError, ApiSuccess } from '#contracts/common';
import type { UserProfile } from '#contracts/user';
import * as authService from '#services/auth';

export function signUp(req: Request, res: Response): Response {
  const body = matchedData<SignUpRequest>(req, { locations: ['body'] });
  const user = authService.signUp(body);

  const payload: ApiSuccess<{ user: UserProfile }> = {
    success: true,
    data: { user },
    meta: { requestId: req.requestId },
  };

  return res.status(201).json(payload);
}

export function signIn(req: Request, res: Response): Response {
  const body = matchedData<SignInRequest>(req, { locations: ['body'] });
  const session = authService.signIn(body);

  const payload: ApiSuccess<AuthSessionResponse> = {
    success: true,
    data: session,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export function signOut(req: Request, res: Response): Response {
  const body = matchedData<SignOutRequest>(req, { locations: ['body'] });
  const result = authService.signOut(body);

  const payload: ApiSuccess<{ revoked: boolean }> = {
    success: true,
    data: result,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export function forgotPassword(req: Request, res: Response): Response {
  const body = matchedData<ForgotPasswordRequest>(req, { locations: ['body'] });
  const result = authService.forgotPassword(body);

  const payload: ApiSuccess<{ requested: boolean }> = {
    success: true,
    data: result,
    meta: { requestId: req.requestId },
  };

  return res.json(payload);
}

export function resetPassword(req: Request, res: Response): Response {
  const body = matchedData<ResetPasswordRequest>(req, { locations: ['body'] });
  const result = authService.resetPassword(body);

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

export function otpVerification(req: Request, res: Response): Response {
  const body = matchedData<OtpVerificationRequest>(req, { locations: ['body'] });
  const result = authService.verifyOtp(body);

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
