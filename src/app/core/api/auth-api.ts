import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  AuthResponse,
  GoogleLoginRequest,
  LoginRequest,
  MessageResponse,
  ResetPasswordRequest,
  VerifyTwoFactorRequest,
} from '../models/auth.models';
import { API_BASE_URL } from './api-config';

/** Endpoints públicos de /auth. Só faz as chamadas HTTP; o estado da sessão fica no AuthService. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(API_BASE_URL)}/auth`;

  login(body: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/login`, body);
  }

  verifyTwoFactor(body: VerifyTwoFactorRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/verify-2fa`, body);
  }

  /** Signs in with a Google ID token. Same response as the normal login, without a 2FA step. */
  google(body: GoogleLoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/google`, body);
  }

  resendTwoFactor(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/resend-2fa`, { email });
  }

  forgotPassword(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/forgot-password`, { email });
  }

  resetPassword(body: ResetPasswordRequest): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.base}/reset-password`, body);
  }

  /** Gera um novo access token. Não devolve um novo refresh token. */
  refresh(refreshToken: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.base}/refresh`, { refreshToken });
  }
}
