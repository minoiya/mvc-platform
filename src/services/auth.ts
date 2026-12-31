import { createHash, randomInt, randomUUID } from 'node:crypto';
import { and, eq, gt, lte } from 'drizzle-orm';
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
import { db } from '#database/index';
import { otpCodes, passwordResetTokens, revokedRefreshTokens, users } from '#database/schema';
import * as userService from '#services/user';
import { hashPassword, verifyPassword } from '#utils/password';

export interface AuthCleanupResult {
  revokedRefreshTokens: number;
  passwordResetTokens: number;
  otpCodes: number;
}

const accessSecretKey = new TextEncoder().encode(jwtAccessSecret);
const refreshSecretKey = new TextEncoder().encode(jwtRefreshSecret);

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes

function hashToken(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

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
  const tokenHash = hashToken(input.refreshToken);

  const [revoked] = await db
    .select({ id: revokedRefreshTokens.id })
    .from(revokedRefreshTokens)
    .where(eq(revokedRefreshTokens.tokenHash, tokenHash))
    .limit(1);

  if (revoked) {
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

    const expiresAt =
      typeof payload.exp === 'number'
        ? new Date(payload.exp * 1000)
        : new Date(Date.now() + jwtRefreshExpiresInSeconds * 1000);

    await db
      .insert(revokedRefreshTokens)
      .values({ tokenHash, expiresAt })
      .onConflictDoNothing({ target: revokedRefreshTokens.tokenHash });

    return issueSession(user);
  } catch {
    return null;
  }
}

export async function signOut(input: SignOutRequest): Promise<{ revoked: boolean }> {
  const tokenHash = hashToken(input.refreshToken);
  const expiresAt = new Date(Date.now() + jwtRefreshExpiresInSeconds * 1000);

  await db
    .insert(revokedRefreshTokens)
    .values({ tokenHash, expiresAt })
    .onConflictDoNothing({ target: revokedRefreshTokens.tokenHash });

  return { revoked: true };
}

export async function forgotPassword(input: ForgotPasswordRequest): Promise<{ requested: boolean }> {
  const resetToken = `reset_${randomUUID()}`;
  const otp = String(randomInt(100000, 1000000));
  const now = Date.now();

  await Promise.all([
    db.insert(passwordResetTokens).values({
      tokenHash: hashToken(resetToken),
      identity: input.identity,
      expiresAt: new Date(now + RESET_TOKEN_TTL_MS),
    }),
    db.insert(otpCodes).values({
      codeHash: hashToken(otp),
      identity: input.identity,
      expiresAt: new Date(now + OTP_TTL_MS),
    }),
  ]);

  return { requested: true };
}

export async function resetPassword(input: ResetPasswordRequest): Promise<{ reset: boolean }> {
  const tokenHash = hashToken(input.resetToken);
  const now = new Date();

  const reset = await db.transaction(async (tx) => {
    const [deleted] = await tx
      .delete(passwordResetTokens)
      .where(and(eq(passwordResetTokens.tokenHash, tokenHash), gt(passwordResetTokens.expiresAt, now)))
      .returning({ identity: passwordResetTokens.identity });

    if (!deleted) {
      return false;
    }

    const [updatedUser] = await tx
      .update(users)
      .set({
        passwordHash: hashPassword(input.newPassword),
        updatedAt: now,
      })
      .where(eq(users.username, deleted.identity))
      .returning({ id: users.id });

    if (!updatedUser) {
      return false;
    }

    return true;
  });

  return { reset };
}

export async function verifyOtp(input: OtpVerificationRequest): Promise<{ verified: boolean }> {
  const codeHash = hashToken(input.otp);
  const now = new Date();

  const [deleted] = await db
    .delete(otpCodes)
    .where(and(eq(otpCodes.codeHash, codeHash), gt(otpCodes.expiresAt, now)))
    .returning({ id: otpCodes.id });

  return { verified: Boolean(deleted) };
}

export async function cleanupExpiredAuthRecords(now: Date = new Date()): Promise<AuthCleanupResult> {
  const [deletedRefreshTokens, deletedResetTokens, deletedOtpCodes] = await Promise.all([
    db
      .delete(revokedRefreshTokens)
      .where(lte(revokedRefreshTokens.expiresAt, now))
      .returning({ id: revokedRefreshTokens.id }),
    db
      .delete(passwordResetTokens)
      .where(lte(passwordResetTokens.expiresAt, now))
      .returning({ id: passwordResetTokens.id }),
    db.delete(otpCodes).where(lte(otpCodes.expiresAt, now)).returning({ id: otpCodes.id }),
  ]);

  return {
    revokedRefreshTokens: deletedRefreshTokens.length,
    passwordResetTokens: deletedResetTokens.length,
    otpCodes: deletedOtpCodes.length,
  };
}
