import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  it('shows the message returned by the backend', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(ForgotPassword);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const input = el.querySelector('input')!;
    input.value = 'ana@exemplo.com';
    input.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = TestBed.inject(HttpTestingController).expectOne('/api/auth/forgot-password');
    expect(req.request.body).toEqual({ email: 'ana@exemplo.com' });
    req.flush({ message: 'Se o e-mail existir, enviaremos um link.' });
    await fixture.whenStable();

    expect(el.querySelector('[role="status"]')?.textContent).toContain(
      'Se o e-mail existir, enviaremos um link.',
    );
  });
});
