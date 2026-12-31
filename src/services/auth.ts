import { randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import {
  jwtAccessExpiresInSeconds,
  jwtAccessSecret,
  jwtRefreshExpiresInSeconds,
  jwtRefreshSecret,
} from '#config/security';
import type {
  AuthSessionResponse,
  ForgotPasswordRequest,
  OtpVerificationRequest,
  RefreshTokenRequest,
  ResetPasswordRequest,
  SignInRequest,
  SignOutRequest,
  SignUpRequest,
} from '#contracts/auth';
import type { UserProfile } from '#contracts/user';
import * as userService from '#services/user';
import { verifyPassword } from '#utils/password';

const accessSecretKey = new TextEncoder().encode(jwtAccessSecret);
const refreshSecretKey = new TextEncoder().encode(jwtRefreshSecret);

const revokedRefreshTokens = new Set<string>();
const pendingResetTokens = new Map<string, string>();
const pendingOtps = new Map<string, string>();

async function issueSession(
  user: Pick<UserProfile, 'id' | 'username' | 'isAdmin' | 'fullName'>
): Promise<AuthSessionResponse> {
  const accessToken = await new SignJWT({
    fullName: user.fullName,
    username: user.username,
    isAdmin: user.isAdmin,
    type: 'access',
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${jwtAccessExpiresInSeconds}s`)
    .sign(accessSecretKey);

  const refreshToken = await new SignJWT({
    type: 'refresh',
    jti: randomUUID(),
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${jwtRefreshExpiresInSeconds}s`)
    .sign(refreshSecretKey);

  return {
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
    expiresIn: jwtAccessExpiresInSeconds,
  };
}

export async function signUp(input: SignUpRequest): Promise<UserProfile> {
  return userService.createUser(
    {
      username: input.username,
      fullName: input.fullName,
      password: input.password,
    },
    input.password
  );
}

export async function signIn(input: SignInRequest): Promise<AuthSessionResponse | null> {
  const user = await userService.getUserAuthByUsername(input.identity);
  if (!user) return null;

  const isValid = verifyPassword(input.password, user.passwordHash);
  if (!isValid) return null;

  return issueSession(user);
}

export async function refreshSession(input: RefreshTokenRequest): Promise<AuthSessionResponse | null> {
  if (revokedRefreshTokens.has(input.refreshToken)) {
    return null;
  }

  try {
    const { payload } = await jwtVerify(input.refreshToken, refreshSecretKey);
    const sub = typeof payload.sub === 'string' ? payload.sub : '';
    if (!sub || payload.type !== 'refresh') {
      return null;
    }

    const user = await userService.getUserById(sub);
    if (!user) return null;

    revokedRefreshTokens.add(input.refreshToken);
    return issueSession(user);
  } catch {
    return null;
  }
}

export function signOut(input: SignOutRequest): { revoked: boolean } {
  revokedRefreshTokens.add(input.refreshToken);
  return { revoked: true };
}

export function forgotPassword(input: ForgotPasswordRequest): { requested: boolean } {
  const resetToken = `reset_${randomUUID()}`;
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
