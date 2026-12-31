import type { Request, Response } from 'express';
import { nodeEnv } from '#config/env';
import * as defaultUserService from '#services/user';

function getUserService(req: Request): typeof defaultUserService {
  return req.app.locals.services?.userService ?? defaultUserService;
}

function formatUptime(seconds: number): string {
  const totalSeconds = Math.floor(seconds);
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m ${totalSeconds % 60}s`;
}

export async function dashboard(req: Request, res: Response): Promise<void> {
  const stats = await getUserService(req).getDashboardStats();
  const memoryMb = (process.memoryUsage().rss / 1024 / 1024).toFixed(1);

  res.render('admin/dashboard', {
    title: 'Dashboard',
    pageTitle: 'Dashboard',
    stats: {
      ...stats,
      recentUsers: stats.recentUsers.map((user) => ({
        ...user,
        createdAtFormatted: user.createdAt.toISOString().slice(0, 16).replace('T', ' '),
      })),
    },
    serverInfo: {
      nodeVersion: process.version,
      environment: nodeEnv,
      uptime: formatUptime(process.uptime()),
      memoryRss: `${memoryMb} MB`,
    },
  });
}

export function userManagement(_req: Request, res: Response): void {
  res.render('admin/users/index', {
    title: 'User Management',
    pageTitle: 'User Management',
  });
}

export function signIn(_req: Request, res: Response): void {
  res.render('admin/auth/sign-in', {
    title: 'Sign In',
  });
}

export function forgotPassword(_req: Request, res: Response): void {
  res.render('admin/auth/forgot-password', {
    title: 'Forgot Password',
  });
}

export function resetPassword(req: Request, res: Response): void {
  res.render('admin/auth/reset-password', {
    title: 'Reset Password',
    resetToken: typeof req.query.token === 'string' ? req.query.token : '',
  });
}

export function otpVerification(_req: Request, res: Response): void {
  res.render('admin/auth/otp-verification', {
    title: 'OTP Verification',
  });
}
