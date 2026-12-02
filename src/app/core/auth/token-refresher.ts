import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, finalize, map, Observable, shareReplay, Subject, throwError } from 'rxjs';
import { AuthApi } from '../api/auth-api';
import { TokenStorage } from './token-storage';

/**
 * Renova o access token usando o refresh token, com "fila única":
 * se 3 requisições recebem 401 ao mesmo tempo, só UMA chamada a /auth/refresh é feita
 * e as 3 esperam o mesmo resultado.
 *
 * Como funciona: guardamos o Observable da renovação em andamento (`inFlight`).
 * Quem chamar refresh() enquanto ele existe recebe o mesmo Observable.
 * O shareReplay faz todos compartilharem uma única requisição HTTP (sem ele, cada
 * subscribe dispararia uma chamada nova). Ao terminar (sucesso ou erro), limpamos `inFlight`.
 */
@Injectable({ providedIn: 'root' })
export class TokenRefresher {
  private readonly tokens = inject(TokenStorage);
  private readonly authApi = inject(AuthApi);

  private inFlight: Observable<string> | null = null;
  private readonly expired = new Subject<void>();

  /** Emite quando a sessão acabou (refresh recusado). O AuthService escuta para limpar o usuário. */
  readonly sessionExpired$ = this.expired.asObservable();

  /** Retorna o novo access token. */
  refresh(): Observable<string> {
    if (this.inFlight) {
      return this.inFlight;
    }

    const refreshToken = this.tokens.getRefreshToken();
    if (!refreshToken) {
      this.expireSession();
      return throwError(() => new Error('Sem refresh token.'));
    }

    this.inFlight = this.authApi.refresh(refreshToken).pipe(
      map((response) => {
        if (!response.accessToken) {
          // Ex.: o usuário precisa passar pelo 2FA de novo.
          throw new Error('Refresh sem access token.');
        }
        this.tokens.setAccessToken(response.accessToken);
        return response.accessToken;
      }),
      catchError((error: unknown) => {
        // Backend fora do ar (status 0) ou erro 5xx: não é culpa do token, então
        // mantemos a sessão para tentar de novo depois. Qualquer outro erro encerra a sessão.
        if (!isServerUnavailable(error)) {
          this.expireSession();
        }
        return throwError(() => error);
      }),
      finalize(() => (this.inFlight = null)),
      shareReplay({ bufferSize: 1, refCount: false }),
    );

    return this.inFlight;
  }

  private expireSession(): void {
    this.tokens.clear();
    this.expired.next();
  }
}

function isServerUnavailable(error: unknown): boolean {
  return error instanceof HttpErrorResponse && (error.status === 0 || error.status >= 500);
}
