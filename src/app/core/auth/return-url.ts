const DEFAULT_URL = '/teams';

/**
 * Valida o ?returnUrl= antes de navegar: só aceita caminhos internos ("/teams/3"),
 * nunca outro site ("//site.com", "https://...") — evita "open redirect".
 */
export function safeReturnUrl(url: string | null | undefined): string {
  if (!url || !url.startsWith('/') || url.startsWith('//') || url.startsWith('/\\')) {
    return DEFAULT_URL;
  }
  if (url.startsWith('/login') || url.startsWith('/verify-2fa')) {
    return DEFAULT_URL;
  }
  return url;
}
