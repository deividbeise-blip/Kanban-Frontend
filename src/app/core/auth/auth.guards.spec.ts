import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { authGuard, guestGuard } from './auth.guards';
import { AuthService } from './auth.service';
import { safeReturnUrl } from './return-url';

function setup(authenticated: boolean) {
  const fakeAuth = {
    isAuthenticated: signal(authenticated),
    whenReady: () => Promise.resolve(),
  };
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: fakeAuth }],
  });
}

const route = {} as ActivatedRouteSnapshot;
const state = (url: string) => ({ url }) as RouterStateSnapshot;

describe('authGuard', () => {
  it('lets authenticated users in', async () => {
    setup(true);
    const result = await TestBed.runInInjectionContext(() => authGuard(route, state('/teams')));
    expect(result).toBe(true);
  });

  it('sends visitors to /login keeping the requested url', async () => {
    setup(false);
    const result = await TestBed.runInInjectionContext(() => authGuard(route, state('/teams/7')));
    expect((result as UrlTree).toString()).toBe('/login?returnUrl=%2Fteams%2F7');
  });
});

describe('guestGuard', () => {
  it('sends authenticated users to /teams', async () => {
    setup(true);
    const result = await TestBed.runInInjectionContext(() => guestGuard(route, state('/login')));
    expect((result as UrlTree).toString()).toBe('/teams');
  });

  it('lets visitors in', async () => {
    setup(false);
    const result = await TestBed.runInInjectionContext(() => guestGuard(route, state('/login')));
    expect(result).toBe(true);
  });
});

describe('safeReturnUrl', () => {
  it('accepts internal paths and rejects external ones', () => {
    expect(safeReturnUrl('/teams/3')).toBe('/teams/3');
    expect(safeReturnUrl('//evil.com')).toBe('/teams');
    expect(safeReturnUrl('https://evil.com')).toBe('/teams');
    expect(safeReturnUrl(null)).toBe('/teams');
    expect(safeReturnUrl('/login')).toBe('/teams');
  });
});
