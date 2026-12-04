/**
 * Configuração de desenvolvimento (usada pelo `ng serve`).
 * '/api' é repassado para http://localhost:8080 pelo proxy.conf.json.
 */
export const environment = {
  production: false,
  apiUrl: '/api',
  // Google Sign-In is disabled in local development by default (the button is hidden).
  // To try it locally, build with GOOGLE_CLIENT_ID set (see README, "Google Sign-In").
  googleClientId: '',
};
