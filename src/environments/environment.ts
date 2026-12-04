/**
 * Formato base do environment. Este arquivo é sempre substituído no build
 * (fileReplacements em angular.json):
 * - `ng serve` / testes -> environment.development.ts ('/api' via proxy.conf.json);
 * - `pnpm run build`    -> environment.production.ts, gerado por scripts/set-env.mjs
 *                          a partir da variável de ambiente API_URL (não versionado).
 */
export const environment = {
  production: false,
  apiUrl: '/api',
  /** Google OAuth Web client ID; empty disables the Google sign-in button. */
  googleClientId: '',
};
