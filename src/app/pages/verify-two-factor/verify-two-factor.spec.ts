import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { VerifyTwoFactor } from './verify-two-factor';

describe('VerifyTwoFactor', () => {
  function setup(state: unknown) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    vi.spyOn(TestBed.inject(Location), 'getState').mockReturnValue(state);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    return router;
  }

  afterEach(() => vi.useRealTimers());

  it('goes back to login when opened without an e-mail in the state', () => {
    const router = setup({});
    TestBed.createComponent(VerifyTwoFactor);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/login', { replaceUrl: true });
  });

  it('uses one-time-code autocomplete and enables resend after 60 seconds', async () => {
    vi.useFakeTimers();
    setup({ email: 'ana@exemplo.com' });
    const fixture = TestBed.createComponent(VerifyTwoFactor);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const resend = () =>
      Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Reenviar'))!;

    expect(el.querySelector('input')?.getAttribute('autocomplete')).toBe('one-time-code');
    expect(resend().disabled).toBe(true);
    expect(resend().textContent).toContain('60 s');

    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    expect(resend().disabled).toBe(false);
  });

  it('restarts the countdown when the backend answers 429', async () => {
    vi.useFakeTimers();
    setup({ email: 'ana@exemplo.com' });
    const fixture = TestBed.createComponent(VerifyTwoFactor);
    vi.advanceTimersByTime(60_000);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    Array.from(el.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('Reenviar'))!
      .click();

    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/resend-2fa')
      .flush({ message: 'Aguarde para reenviar.' }, { status: 429, statusText: 'Too Many' });
    // Deixa a Promise do resend() terminar e redesenha a tela.
    await vi.advanceTimersByTimeAsync(0);
    fixture.detectChanges();

    expect(el.textContent).toContain('Aguarde para reenviar.');
    expect(el.textContent).toContain('Reenviar código em 60 s');
  });
});
