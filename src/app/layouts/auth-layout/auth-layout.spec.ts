import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { AuthLayout } from './auth-layout';

describe('AuthLayout', () => {
  afterEach(() => localStorage.removeItem('kanban.authTheme'));

  it('switches only the form side to dark, keeping the showcase panel', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(AuthLayout);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const root = el.querySelector('.auth-theme')!;

    expect(root.classList).not.toContain('auth-dark');
    expect(el.querySelector('app-auth-showcase')).not.toBeNull();

    el.querySelector<HTMLButtonElement>('app-theme-toggle button')!.click();
    await fixture.whenStable();

    expect(root.classList).toContain('auth-dark');
    // O painel de apresentação continua presente e não depende do tema.
    expect(el.querySelector('app-auth-showcase')).not.toBeNull();
  });

  it('shows the "Privacidade" footer link only on the login and register screens', async () => {
    @Component({ template: '' })
    class Blank {}
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: AuthLayout,
            children: ['login', 'register', 'forgot-password', 'privacy'].map((path) => ({
              path,
              component: Blank,
            })),
          },
        ]),
      ],
    });
    const router = TestBed.inject(Router);
    const fixture = TestBed.createComponent(AuthLayout);
    const privacyLink = () =>
      (fixture.nativeElement as HTMLElement).querySelector('footer a[href="/privacy"]');

    for (const [url, visible] of [
      ['/login', true],
      ['/register?x=1', true],
      ['/forgot-password', false],
      ['/privacy', false],
    ] as const) {
      await router.navigateByUrl(url);
      await fixture.whenStable();
      expect(!!privacyLink(), url).toBe(visible);
    }
  });
});
