import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * URL base da API (sem barra no final). Vem do environment, mas como é um token de
 * injeção dá para trocar nos testes: { provide: API_BASE_URL, useValue: '/api' }.
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => environment.apiUrl.replace(/\/$/, ''),
});
