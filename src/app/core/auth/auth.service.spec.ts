import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { TokenStorage } from './token-storage';

const ME = { id: 1, name: 'Ana', email: 'ana@exemplo.com', lastLoginAt: null };

describe('AuthService', () => {
  let auth: AuthService;
  let backend: HttpTestingController;
  let tokens: TokenStorage;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        // Rota fake para o logout() ter para onde navegar
        provideRouter([{ path: 'login', children: [] }]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(AuthService);
    backend = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenStorage);
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  it('is unauthenticated right away when there is no refresh token', async () => {
    await auth.restoreSession();
    expect(auth.status()).toBe('unauthenticated');
  });

  it('restores the session with refresh + /users/me', async () => {
    localStorage.setItem('kanban.refreshToken', 'refresh-1');
    const restoring = auth.restoreSession();
    expect(auth.status()).toBe('loading');

    backend.expectOne('/api/auth/refresh').flush({ accessToken: 'access-1' });
    await Promise.resolve();
    const me = backend.expectOne('/api/users/me');
    expect(me.request.headers.get('Authorization')).toBe('Bearer access-1');
    me.flush(ME);
    await restoring;

    expect(auth.status()).toBe('authenticated');
    expect(auth.user()?.name).toBe('Ana');
  });

  it('does not store tokens when login requires 2FA', async () => {
    const login = auth.login('ana@exemplo.com', 'segredo123');
    backend
      .expectOne('/api/auth/login')
      .flush({ requiresTwoFactor: true, accessToken: null, refreshToken: null });

    const response = await login;
    expect(response.requiresTwoFactor).toBe(true);
    expect(tokens.getRefreshToken()).toBeNull();
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('clears everything on logout', async () => {
    tokens.save('access-1', 'refresh-1');
    auth.logout();
    expect(tokens.accessToken()).toBeNull();
    expect(tokens.getRefreshToken()).toBeNull();
    expect(auth.status()).toBe('unauthenticated');
  });
});
