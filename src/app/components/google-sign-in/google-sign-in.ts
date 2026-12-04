import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { parseApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import {
  GOOGLE_CLIENT_ID,
  GoogleAccountsId,
  GoogleCredentialResponse,
  GoogleIdentity,
} from '../../core/auth/google-identity';
import { safeReturnUrl } from '../../core/auth/return-url';
import { AuthTheme, ColorScheme } from '../../core/theme/auth-theme';
import { Alert } from '../alert/alert';
import { Spinner } from '../spinner/spinner';

// User-facing messages follow the app language (Portuguese).
const LOAD_FAILED_MESSAGE =
  'Não foi possível carregar o login com Google. Verifique sua conexão e tente novamente.';
const GOOGLE_REJECTED_MESSAGE = 'Não foi possível entrar com essa conta Google. Tente novamente.';

/**
 * "Sign in with Google" for the login and register screens.
 *
 * Uses the official Google Identity Services button (rendered by Google, so it follows
 * Google's branding guidelines). When Google returns the credential (an ID token), it is
 * sent to POST /auth/google and the session starts exactly like a normal login after 2FA.
 *
 * Note: when the user closes Google's popup, GIS does not call us back. Nothing was
 * started on our side at that point (the loading state only begins when a credential
 * arrives), so the button simply stays available.
 *
 * Hidden when no Google client ID is configured (see GOOGLE_CLIENT_ID in set-env.mjs).
 */
@Component({
  selector: 'app-google-sign-in',
  imports: [Alert, Spinner],
  templateUrl: './google-sign-in.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class GoogleSignIn {
  /** Button label chosen by Google: "Fazer login com o Google" or "Inscrever-se com o Google". */
  readonly text = input<'signin_with' | 'signup_with'>('signin_with');

  private readonly clientId = inject(GOOGLE_CLIENT_ID);
  private readonly googleIdentity = inject(GoogleIdentity);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly theme = inject(AuthTheme);
  private readonly buttonHost = viewChild<ElementRef<HTMLElement>>('buttonHost');

  protected readonly enabled = this.clientId !== '';
  /** GIS loaded and initialized: the button can be rendered. */
  protected readonly ready = signal(false);
  /** The GIS script could not be loaded (offline, blocked by an extension...). */
  protected readonly loadFailed = signal(false);
  /** A credential arrived and we are signing in with the backend. */
  protected readonly signingIn = signal(false);
  protected readonly error = signal<string | null>(null);

  private api: GoogleAccountsId | null = null;

  constructor() {
    if (!this.enabled) {
      return;
    }
    afterNextRender(() => this.init());
    // Re-render Google's button whenever the auth theme (light/dark) changes.
    effect(() => {
      const scheme = this.theme.scheme();
      if (this.ready()) {
        this.renderButton(scheme);
      }
    });
    inject(DestroyRef).onDestroy(() => this.api?.cancel());
  }

  protected retry(): void {
    this.error.set(null);
    this.loadFailed.set(false);
    this.init();
  }

  private async init(): Promise<void> {
    try {
      const api = await this.googleIdentity.load();
      api.initialize({
        client_id: this.clientId,
        callback: (response) => this.onCredential(response),
        ux_mode: 'popup',
      });
      this.api = api;
      this.ready.set(true);
    } catch {
      this.loadFailed.set(true);
      this.error.set(LOAD_FAILED_MESSAGE);
    }
  }

  private renderButton(scheme: ColorScheme): void {
    const host = this.buttonHost()?.nativeElement;
    if (!host || !this.api) {
      return;
    }
    host.replaceChildren();
    this.api.renderButton(host, {
      type: 'standard',
      theme: scheme === 'dark' ? 'filled_black' : 'outline',
      size: 'large',
      text: this.text(),
      shape: 'rectangular',
      logo_alignment: 'center',
      // GIS accepts 200–400px; follow the card width.
      width: Math.round(Math.min(400, Math.max(200, host.clientWidth || 320))),
      locale: 'pt-BR',
    });
  }

  private async onCredential(response: GoogleCredentialResponse): Promise<void> {
    if (!response.credential) {
      this.error.set(GOOGLE_REJECTED_MESSAGE);
      return;
    }
    this.error.set(null);
    this.signingIn.set(true);
    try {
      await this.auth.loginWithGoogle(response.credential);
      // Same destination as the normal login: the page the user tried to open, or /teams.
      const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
      await this.router.navigateByUrl(safeReturnUrl(returnUrl));
    } catch (err) {
      this.error.set(messageFor(err));
    } finally {
      this.signingIn.set(false);
    }
  }
}

/** 401 = Google token rejected by the backend; network and other errors use the default parser. */
function messageFor(err: unknown): string {
  if (err instanceof HttpErrorResponse && err.status === 401) {
    const backendMessage = (err.error as { message?: string } | null)?.message?.trim();
    return backendMessage || GOOGLE_REJECTED_MESSAGE;
  }
  if (!(err instanceof HttpErrorResponse)) {
    return GOOGLE_REJECTED_MESSAGE;
  }
  return parseApiError(err).message;
}
