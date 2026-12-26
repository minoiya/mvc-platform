import { randomUUID } from 'node:crypto';
import type {
  AuthSessionResponse,
  ForgotPasswordRequest,
  OtpVerificationRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignOutRequest,
  SignUpRequest,
} from '#contracts/auth';
import type { UserProfile } from '#contracts/user';
import * as userService from '#services/user';

const revokedRefreshTokens = new Set<string>();
const pendingResetTokens = new Map<string, string>();
const pendingOtps = new Map<string, string>();

export function signUp(input: SignUpRequest): UserProfile {
  return userService.createUser({
    username: input.username,
    fullName: input.fullName,
  });
}

export function signIn(input: SignInRequest): AuthSessionResponse {
  const refreshToken = `mock_rt_${randomUUID()}`;
  const resetToken = `mock_reset_${randomUUID()}`;

  pendingResetTokens.set(resetToken, input.identity);
  pendingOtps.set('123456', input.identity);

  return {
    accessToken: `mock_at_${randomUUID()}`,
    refreshToken,
    tokenType: 'Bearer',
    expiresIn: 900,
  };
}

export function signOut(input: SignOutRequest): { revoked: boolean } {
  revokedRefreshTokens.add(input.refreshToken);
  return { revoked: true };
}

export function forgotPassword(input: ForgotPasswordRequest): { requested: boolean } {
  const resetToken = `mock_reset_${randomUUID()}`;
  pendingResetTokens.set(resetToken, input.identity);
  pendingOtps.set('123456', input.identity);

  return { requested: true };
}

export function resetPassword(input: ResetPasswordRequest): { reset: boolean } {
  if (!pendingResetTokens.has(input.resetToken)) {
    return { reset: false };
  }

  pendingResetTokens.delete(input.resetToken);
  return { reset: true };
}

export function verifyOtp(input: OtpVerificationRequest): { verified: boolean } {
  if (!pendingOtps.has(input.otp)) {
    return { verified: false };
  }

  pendingOtps.delete(input.otp);
  return { verified: true };
}
