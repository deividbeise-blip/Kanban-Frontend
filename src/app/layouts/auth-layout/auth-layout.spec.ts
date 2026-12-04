import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
});
