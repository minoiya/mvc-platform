export interface SignUpRequest {
  username: string;
  password: string;
  fullName: string;
}

export interface SignInRequest {
  identity: string;
  password: string;
}

export interface SignOutRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  identity: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
  newPasswordConfirm: string;
}

export interface OtpVerificationRequest {
  otp: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}
