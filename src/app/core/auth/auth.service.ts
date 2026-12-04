import { computed, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthApi } from '../api/auth-api';
import { UsersApi } from '../api/users-api';
import { AuthResponse } from '../models/auth.models';
import { User } from '../models/user.models';
import { TokenRefresher } from './token-refresher';
import { TokenStorage } from './token-storage';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

/**
 * Estado da sessão do usuário, exposto como signals (leitura reativa nos templates):
 * - status: 'loading' enquanto restauramos a sessão ao abrir o app;
 * - user: dados de /users/me quando autenticado.
 *
 * As páginas chamam login(), verifyTwoFactor() e logout(); os guards usam whenReady().
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly tokens = inject(TokenStorage);
  private readonly refresher = inject(TokenRefresher);
  private readonly authApi = inject(AuthApi);
  private readonly usersApi = inject(UsersApi);
  private readonly router = inject(Router);

  private readonly _status = signal<AuthStatus>('loading');
  private readonly _user = signal<User | null>(null);

  readonly status = this._status.asReadonly();
  readonly user = this._user.asReadonly();
  readonly isAuthenticated = computed(() => this._status() === 'authenticated');

  private restoring: Promise<void> | null = null;

  constructor() {
    // Quando o interceptor não consegue renovar o token, a sessão acabou.
    this.refresher.sessionExpired$.pipe(takeUntilDestroyed()).subscribe(() => this.resetState());
  }

  /**
   * Restaura a sessão ao abrir/recarregar o app: o access token só existia em memória,
   * então usamos o refresh token (localStorage) para pegar um novo e depois buscamos /users/me.
   * Chamadas repetidas reaproveitam a mesma Promise.
   */
  restoreSession(): Promise<void> {
    this.restoring ??= this.doRestore();
    return this.restoring;
  }

  /** Resolve quando o status deixa de ser 'loading'. Usado pelos guards. */
  whenReady(): Promise<void> {
    return this.restoreSession();
  }

  /** Se o backend pedir 2FA, devolve a resposta sem iniciar a sessão. */
  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await firstValueFrom(this.authApi.login({ email, password }));
    if (!response.requiresTwoFactor) {
      await this.startSession(response);
    }
    return response;
  }

  async verifyTwoFactor(email: string, code: string): Promise<void> {
    const response = await firstValueFrom(this.authApi.verifyTwoFactor({ email, code }));
    await this.startSession(response);
  }

  /**
   * Signs in with the ID token returned by Google. The backend answers like a completed
   * login (no 2FA), so the session starts exactly as after verifyTwoFactor().
   */
  async loginWithGoogle(idToken: string): Promise<void> {
    const response = await firstValueFrom(this.authApi.google({ idToken }));
    await this.startSession(response);
  }

  /** Não existe logout no servidor: basta descartar os tokens. */
  logout(): void {
    this.tokens.clear();
    this.resetState();
    this.router.navigateByUrl('/login');
  }

  private async doRestore(): Promise<void> {
    if (!this.tokens.getRefreshToken()) {
      this._status.set('unauthenticated');
      return;
    }
    try {
      await firstValueFrom(this.refresher.refresh());
      await this.loadUser();
    } catch {
      this.resetState();
    }
  }

  private async startSession(response: AuthResponse): Promise<void> {
    if (!response.accessToken || !response.refreshToken) {
      throw new Error('Resposta de login sem tokens.');
    }
    this.tokens.save(response.accessToken, response.refreshToken);
    // Se /users/me falhar, a sessão não pode ficar "meio aberta".
    try {
      await this.loadUser();
    } catch (error) {
      this.tokens.clear();
      this.resetState();
      throw error;
    }
  }

  private async loadUser(): Promise<void> {
    const user = await firstValueFrom(this.usersApi.me());
    this._user.set(user);
    this._status.set('authenticated');
  }

  private resetState(): void {
    this._user.set(null);
    this._status.set('unauthenticated');
  }
}
