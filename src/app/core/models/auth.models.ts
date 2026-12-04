/** Interfaces = "DTOs" do backend. Só descrevem o formato do JSON (somem no build). */

export interface LoginRequest {
  email: string;
  password: string;
}

/**
 * Resposta de /auth/login, /auth/verify-2fa e /auth/refresh.
 * Se `requiresTwoFactor` for true, os tokens vêm null e um código foi enviado por e-mail.
 */
export interface AuthResponse {
  requiresTwoFactor: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  message: string | null;
}

export interface VerifyTwoFactorRequest {
  email: string;
  code: string;
}

/** Body of POST /auth/google: the ID token (JWT credential) returned by Google Identity Services. */
export interface GoogleLoginRequest {
  idToken: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
}

/** Respostas que só trazem uma mensagem (reenviar 2FA, esqueci a senha...). */
export interface MessageResponse {
  message: string;
}
