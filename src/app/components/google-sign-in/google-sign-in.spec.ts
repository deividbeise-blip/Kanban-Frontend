import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { settle } from '../../../testing/settle';
import { authInterceptor } from '../../core/auth/auth.interceptor';
import {
  GOOGLE_CLIENT_ID,
  GoogleAccountsId,
  GoogleButtonOptions,
  GoogleCredentialResponse,
  GoogleIdentity,
} from '../../core/auth/google-identity';
import { TokenStorage } from '../../core/auth/token-storage';
import { AuthTheme } from '../../core/theme/auth-theme';
import { GoogleSignIn } from './google-sign-in';

/** Fake `google.accounts.id`: records the config and the rendered buttons. */
function createFakeGis() {
  let callback: ((response: GoogleCredentialResponse) => void) | undefined;
  const rendered: GoogleButtonOptions[] = [];
  const api: GoogleAccountsId = {
    initialize: vi.fn((config) => (callback = config.callback)),
    renderButton: vi.fn((_parent, options) => rendered.push(options)),
    cancel: vi.fn(),
  };
  return {
    api,
    rendered,
    sendCredential: (credential?: string) => callback?.({ credential }),
  };
}

describe('GoogleSignIn', () => {
  let backend: HttpTestingController;
  let router: Router;

  function setup(options: { clientId?: string; load?: () => Promise<GoogleAccountsId> }) {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        {
          provide: GOOGLE_CLIENT_ID,
          useValue: options.clientId ?? 'test-client.apps.googleusercontent.com',
        },
        { provide: GoogleIdentity, useValue: { load: options.load ?? (() => Promise.reject()) } },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  }

  async function render(text: 'signin_with' | 'signup_with' = 'signin_with') {
    const fixture = TestBed.createComponent(GoogleSignIn);
    fixture.componentRef.setInput('text', text);
    await settle(fixture);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => localStorage.clear());

  it('renders nothing when no Google client ID is configured', async () => {
    const load = vi.fn();
    setup({ clientId: '', load });
    const { el } = await render();

    expect(el.querySelector('[data-testid="google-button"]')).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it("renders Google's button and follows the light/dark auth theme", async () => {
    const gis = createFakeGis();
    setup({ load: () => Promise.resolve(gis.api) });
    const { fixture } = await render('signup_with');

    expect(gis.api.initialize).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'test-client.apps.googleusercontent.com' }),
    );
    expect(gis.rendered.at(-1)).toEqual(
      expect.objectContaining({ theme: 'outline', text: 'signup_with', locale: 'pt-BR' }),
    );

    TestBed.inject(AuthTheme).toggle();
    await settle(fixture);
    expect(gis.rendered.at(-1)?.theme).toBe('filled_black');
  });

  it('signs in with the Google credential like a normal login and goes to /teams', async () => {
    const gis = createFakeGis();
    setup({ load: () => Promise.resolve(gis.api) });
    const { fixture } = await render();

    gis.sendCredential('google-id-token');
    const google = backend.expectOne('/api/auth/google');
    expect(google.request.method).toBe('POST');
    expect(google.request.body).toEqual({ idToken: 'google-id-token' });
    google.flush({ requiresTwoFactor: false, accessToken: 'access-1', refreshToken: 'refresh-1' });
    await settle(fixture);

    const me = backend.expectOne('/api/users/me');
    expect(me.request.headers.get('Authorization')).toBe('Bearer access-1');
    me.flush({ id: 1, name: 'Ana', email: 'ana@gmail.com', lastLoginAt: null });
    await settle(fixture);

    expect(TestBed.inject(TokenStorage).getRefreshToken()).toBe('refresh-1');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/teams');
  });

  it('shows a friendly message when the backend rejects the Google token (401)', async () => {
    const gis = createFakeGis();
    setup({ load: () => Promise.resolve(gis.api) });
    const { fixture, el } = await render();

    gis.sendCredential('expired-token');
    backend.expectOne('/api/auth/google').flush(null, { status: 401, statusText: 'Unauthorized' });
    await settle(fixture);

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível entrar com essa conta Google',
    );
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(TestBed.inject(TokenStorage).getRefreshToken()).toBeNull();
  });

  it('shows the connection message when the backend is unreachable', async () => {
    const gis = createFakeGis();
    setup({ load: () => Promise.resolve(gis.api) });
    const { fixture, el } = await render();

    gis.sendCredential('google-id-token');
    backend.expectOne('/api/auth/google').error(new ProgressEvent('error'));
    await settle(fixture);

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível conectar ao servidor',
    );
  });

  it('offers a retry when the Google script cannot be loaded', async () => {
    const gis = createFakeGis();
    const load = vi
      .fn<() => Promise<GoogleAccountsId>>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(gis.api);
    setup({ load });
    const { fixture, el } = await render();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar o login com Google',
    );
    Array.from(el.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('Tentar de novo'))!
      .click();
    await settle(fixture);

    expect(load).toHaveBeenCalledTimes(2);
    expect(el.querySelector('[role="alert"]')).toBeNull();
    expect(gis.api.renderButton).toHaveBeenCalled();
  });
});
