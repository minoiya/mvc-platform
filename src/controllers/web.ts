import type { Request, Response } from 'express';

export function home(_req: Request, res: Response): void {
  res.render('web/home', {
    title: 'Home',
    pageTitle: 'Welcome to Minoiya',
  });
}

export function signInPage(_req: Request, res: Response): void {
  res.render('web/auth/sign-in', {
    title: 'Sign In',
  });
}

export function signUpPage(_req: Request, res: Response): void {
  res.render('web/auth/sign-up', {
    title: 'Sign Up',
  });
}

export function forgotPasswordPage(_req: Request, res: Response): void {
  res.render('web/auth/forgot-password', {
    title: 'Forgot Password',
  });
}

export function resetPasswordPage(req: Request, res: Response): void {
  res.render('web/auth/reset-password', {
    title: 'Reset Password',
    resetToken: typeof req.query.token === 'string' ? req.query.token : '',
  });
}

export function otpVerificationPage(_req: Request, res: Response): void {
  res.render('web/auth/otp-verification', {
    title: 'OTP Verification',
  });
}
