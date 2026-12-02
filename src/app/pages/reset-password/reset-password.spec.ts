import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ResetPassword } from './reset-password';

describe('ResetPassword', () => {
  function setup(query: Record<string, string>) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(query) } },
        },
      ],
    });
  }

  it('shows a warning and no form when the token is missing', async () => {
    setup({});
    const fixture = TestBed.createComponent(ResetPassword);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('form')).toBeNull();
    expect(el.textContent).toContain('link de redefinição está incompleto');
  });

  it('sends the token with the new password, without asking for an e-mail', async () => {
    setup({ token: 'abc123' });
    const fixture = TestBed.createComponent(ResetPassword);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const inputs = Array.from(el.querySelectorAll('input'));
    expect(inputs.some((i) => i.type === 'email')).toBe(false);
    for (const input of inputs) {
      input.value = 'novaSenha123';
      input.dispatchEvent(new Event('input'));
    }
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = TestBed.inject(HttpTestingController).expectOne('/api/auth/reset-password');
    expect(req.request.body).toEqual({ token: 'abc123', newPassword: 'novaSenha123' });
    req.flush({ message: 'ok' });
    await fixture.whenStable();

    expect(el.textContent).toContain('Senha alterada!');
  });
});
