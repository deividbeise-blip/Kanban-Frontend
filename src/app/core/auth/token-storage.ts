import { Injectable, signal } from '@angular/core';

const REFRESH_TOKEN_KEY = 'kanban.refreshToken';

/**
 * Guarda os tokens da sessão.
 *
 * - Access token (dura 1 h): SÓ em memória (um signal). Some ao recarregar a página,
 *   o que reduz o estrago se algum script malicioso tentar lê-lo do storage.
 * - Refresh token (dura 3 dias): no localStorage, para a sessão sobreviver ao F5.
 *   Ao abrir o app, usamos ele para pedir um novo access token.
 *
 * O localStorage pode lançar exceção (modo privado, cookies bloqueados), por isso o
 * try/catch: nesse caso o refresh token fica só em memória e a sessão dura até o F5.
 */
@Injectable({ providedIn: 'root' })
export class TokenStorage {
  private readonly access = signal<string | null>(null);
  private memoryRefreshToken: string | null = null;

  /** Access token atual (signal somente leitura). */
  readonly accessToken = this.access.asReadonly();

  getRefreshToken(): string | null {
    try {
      return localStorage.getItem(REFRESH_TOKEN_KEY) ?? this.memoryRefreshToken;
    } catch {
      return this.memoryRefreshToken;
    }
  }

  setAccessToken(token: string | null): void {
    this.access.set(token);
  }

  /** Salva os dois tokens de uma vez (login e 2FA). */
  save(accessToken: string, refreshToken: string): void {
    this.access.set(accessToken);
    this.memoryRefreshToken = refreshToken;
    try {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch {
      // Sem storage: fica só em memória.
    }
  }

  /** Logout = descartar os tokens (não existe logout no servidor). */
  clear(): void {
    this.access.set(null);
    this.memoryRefreshToken = null;
    try {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {
      // Nada a fazer.
    }
  }
}
