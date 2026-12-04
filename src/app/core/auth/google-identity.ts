import { DOCUMENT } from '@angular/common';
import { inject, Injectable, InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Google OAuth Web client ID. Empty string means Google sign-in is disabled. */
export const GOOGLE_CLIENT_ID = new InjectionToken<string>('GOOGLE_CLIENT_ID', {
  providedIn: 'root',
  factory: () => environment.googleClientId.trim(),
});

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client';

/** Minimal typings for the parts of Google Identity Services (GIS) we use. */
export interface GoogleCredentialResponse {
  /** The ID token (JWT) to send to the backend. */
  credential?: string;
}

export interface GoogleButtonOptions {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number;
  locale?: string;
}

export interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: 'popup' | 'redirect';
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
    use_fedcm_for_button?: boolean;
  }): void;
  renderButton(parent: HTMLElement, options: GoogleButtonOptions): void;
  cancel(): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } };
  }
}

/**
 * Loads the official Google Identity Services script on demand (only on the screens that
 * show the Google button) and returns `google.accounts.id`. The script is added once;
 * later calls reuse the same Promise. If it fails to load (offline, blocked by an
 * extension), the Promise rejects and the next call tries again.
 */
@Injectable({ providedIn: 'root' })
export class GoogleIdentity {
  private readonly document = inject(DOCUMENT);
  private loading: Promise<GoogleAccountsId> | null = null;

  load(): Promise<GoogleAccountsId> {
    const ready = this.document.defaultView?.google?.accounts?.id;
    if (ready) {
      return Promise.resolve(ready);
    }
    this.loading ??= new Promise<GoogleAccountsId>((resolve, reject) => {
      const script = this.document.createElement('script');
      script.src = GIS_SCRIPT_URL;
      script.async = true;
      script.defer = true;
      script.onload = () => {
        const api = this.document.defaultView?.google?.accounts?.id;
        if (api) {
          resolve(api);
        } else {
          reject(new Error('Google Identity Services loaded without google.accounts.id.'));
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Could not load Google Identity Services.'));
      };
      this.document.head.appendChild(script);
    }).catch((error: unknown) => {
      // Allow a new attempt (e.g. after the connection comes back).
      this.loading = null;
      throw error;
    });
    return this.loading;
  }
}
