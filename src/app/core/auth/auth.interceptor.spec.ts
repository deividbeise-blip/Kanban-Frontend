import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { API_BASE_URL } from '../api/api-config';
import { authInterceptor } from './auth.interceptor';
import { TokenStorage } from './token-storage';

const UNAUTHORIZED = { status: 401, statusText: 'Unauthorized' };
const REFRESH_URL = '/api/auth/refresh';

describe('authInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  let tokens: TokenStorage;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: API_BASE_URL, useValue: '/api' },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
    tokens = TestBed.inject(TokenStorage);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => {
    backend.verify();
    localStorage.clear();
  });

  it('adds the bearer token to api requests', () => {
    tokens.save('access-1', 'refresh-1');

    http.get('/api/teams/mine').subscribe();

    const req = backend.expectOne('/api/teams/mine');
    expect(req.request.headers.get('Authorization')).toBe('Bearer access-1');
    req.flush([]);
  });

  it('refreshes only once when three requests get 401 at the same time', () => {
    tokens.save('old-access', 'refresh-1');
    const urls = ['/api/teams/mine', '/api/users/me', '/api/notifications'];
    const results: unknown[] = [];

    urls.forEach((url) => http.get(url).subscribe((body) => results.push(body)));
    urls.forEach((url) => {
      const req = backend.expectOne(url);
      expect(req.request.headers.get('Authorization')).toBe('Bearer old-access');
      req.flush(null, UNAUTHORIZED);
    });

    const refreshRequests = backend.match(REFRESH_URL);
    expect(refreshRequests.length).toBe(1);
    expect(refreshRequests[0].request.body).toEqual({ refreshToken: 'refresh-1' });
    refreshRequests[0].flush({ requiresTwoFactor: false, accessToken: 'new-access' });

    urls.forEach((url) => {
      const retry = backend.expectOne(url);
      expect(retry.request.headers.get('Authorization')).toBe('Bearer new-access');
      retry.flush({ url });
    });

    expect(results).toEqual(urls.map((url) => ({ url })));
    expect(tokens.accessToken()).toBe('new-access');
  });

  it('does not try to refresh on 401 from /auth/* routes', () => {
    tokens.save('access-1', 'refresh-1');
    let status = 0;

    http
      .post('/api/auth/login', { email: 'a@a.com', password: 'errada' })
      .subscribe({ error: (e: HttpErrorResponse) => (status = e.status) });

    backend
      .expectOne('/api/auth/login')
      .flush({ message: 'Email ou senha incorretos.' }, UNAUTHORIZED);

    backend.expectNone(REFRESH_URL);
    expect(status).toBe(401);
    expect(tokens.getRefreshToken()).toBe('refresh-1');
  });

  it('clears the session without looping when the refresh token is rejected', () => {
    tokens.save('old-access', 'expired-refresh');
    const errors: number[] = [];

    ['/api/teams/mine', '/api/users/me'].forEach((url) =>
      http.get(url).subscribe({ error: (e: HttpErrorResponse) => errors.push(e.status) }),
    );
    backend.expectOne('/api/teams/mine').flush(null, UNAUTHORIZED);
    backend.expectOne('/api/users/me').flush(null, UNAUTHORIZED);

    const refreshRequests = backend.match(REFRESH_URL);
    expect(refreshRequests.length).toBe(1);
    refreshRequests[0].flush({ message: 'Refresh token expirado.' }, UNAUTHORIZED);

    // Nenhuma nova tentativa: nem refresh, nem repetição das requisições originais.
    backend.expectNone(REFRESH_URL);
    backend.expectNone('/api/teams/mine');
    backend.expectNone('/api/users/me');

    expect(errors).toEqual([401, 401]);
    expect(tokens.accessToken()).toBeNull();
    expect(tokens.getRefreshToken()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login'], expect.anything());
  });

  it('keeps the session when the refresh fails because the server is down', () => {
    tokens.save('old-access', 'refresh-1');

    http.get('/api/teams/mine').subscribe({ error: () => undefined });
    backend.expectOne('/api/teams/mine').flush(null, UNAUTHORIZED);
    backend.expectOne(REFRESH_URL).error(new ProgressEvent('error'));

    expect(tokens.getRefreshToken()).toBe('refresh-1');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('does not touch requests outside the api', () => {
    tokens.save('access-1', 'refresh-1');

    http.get('/assets/data.json').subscribe();

    const req = backend.expectOne('/assets/data.json');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
