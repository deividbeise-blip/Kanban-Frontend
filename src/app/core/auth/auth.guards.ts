import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Guards = funções que o Router chama antes de abrir uma rota.
 * Retornar `true` libera; retornar um UrlTree redireciona.
 *
 * Os dois esperam a restauração da sessão (whenReady) para não mandar para o login
 * quem só está com o access token sendo renovado após um F5.
 * Obs.: inject() precisa ser chamado antes do `await` (depois dele o contexto de injeção se perde).
 */

/** Rotas do app: só para usuários logados. Guarda a rota pedida em ?returnUrl=. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.whenReady();
  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Login, cadastro, 2FA, esqueci a senha: só para visitantes. Logado vai para /teams. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.whenReady();
  return auth.isAuthenticated() ? router.createUrlTree(['/teams']) : true;
};
