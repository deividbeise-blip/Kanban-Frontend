import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, of, switchMap, throwError } from 'rxjs';
import { API_BASE_URL } from '../api/api-config';
import { TokenRefresher } from './token-refresher';
import { TokenStorage } from './token-storage';

/**
 * Interceptor = "filtro" por onde passa toda requisição do HttpClient
 * (parecido com um Filter/Interceptor do Spring, só que no lado do cliente).
 *
 * 1. Adiciona "Authorization: Bearer <token>" nas chamadas à nossa API.
 * 2. Se a resposta for 401 (token vencido), renova o token UMA vez e repete a requisição.
 *    - Rotas /auth/* (login, 2FA, refresh...) não tentam renovar: 401 ali é erro de verdade.
 *    - A requisição repetida não passa de novo por aqui (usa `next` direto), então não há loop.
 * 3. Se a renovação falhar, a sessão é limpa e o usuário vai para /login.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const apiBase = inject(API_BASE_URL);

  // Requisições para outros domínios/arquivos não recebem o token.
  if (!req.url.startsWith(`${apiBase}/`)) {
    return next(req);
  }

  const tokens = inject(TokenStorage);
  const refresher = inject(TokenRefresher);
  const router = inject(Router);

  const isAuthEndpoint = req.url.startsWith(`${apiBase}/auth/`);
  const sentToken = isAuthEndpoint ? null : tokens.accessToken();

  return next(withBearer(req, sentToken)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401 || isAuthEndpoint) {
        return throwError(() => error);
      }

      // Se outra requisição já renovou o token enquanto esta estava em andamento,
      // basta repetir com o token novo, sem renovar de novo.
      const current = tokens.accessToken();
      const newToken$ = current && current !== sentToken ? of(current) : refresher.refresh();

      return newToken$.pipe(
        catchError(() => {
          // Sessão encerrada pelo refresher (refresh vencido/inválido): volta ao login.
          if (!tokens.getRefreshToken()) {
            redirectToLogin(router);
          }
          return throwError(() => error);
        }),
        switchMap((token) => next(withBearer(req, token))),
      );
    }),
  );
};

function withBearer<T>(req: HttpRequest<T>, token: string | null): HttpRequest<T> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

function redirectToLogin(router: Router): void {
  const currentUrl = router.url;
  if (currentUrl.startsWith('/login')) {
    return;
  }
  router.navigate(['/login'], { queryParams: { returnUrl: currentUrl } });
}
