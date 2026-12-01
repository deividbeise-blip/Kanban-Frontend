import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { AuthService } from './core/auth/auth.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor])),
    // Começa a restaurar a sessão assim que o app abre. Não esperamos aqui (sem await):
    // os guards esperam por auth.whenReady() e a tela mostra um carregando enquanto isso.
    provideAppInitializer(() => {
      inject(AuthService).restoreSession();
    }),
  ],
};
