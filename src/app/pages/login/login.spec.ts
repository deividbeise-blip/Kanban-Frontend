import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Login } from './login';

describe('Login', () => {
  const login = vi.fn();
  let router: Router;

  beforeEach(() => {
    login.mockReset();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { login } }],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });

  async function fillAndSubmit() {
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const [email, password] = Array.from(el.querySelectorAll('input'));
    email.value = 'ana@exemplo.com';
    email.dispatchEvent(new Event('input'));
    password.value = 'segredo123';
    password.dispatchEvent(new Event('input'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    return fixture;
  }

  it('goes to 2FA carrying only the e-mail in the navigation state', async () => {
    login.mockResolvedValue({ requiresTwoFactor: true, accessToken: null, refreshToken: null });

    await fillAndSubmit();

    expect(login).toHaveBeenCalledWith('ana@exemplo.com', 'segredo123');
    const [commands, extras] = vi.mocked(router.navigate).mock.calls[0];
    expect(commands).toEqual(['/verify-2fa']);
    expect(extras?.state?.['email']).toBe('ana@exemplo.com');
    expect(JSON.stringify(extras?.state)).not.toContain('segredo123');
  });

  it('goes to /teams when no 2FA is needed', async () => {
    login.mockResolvedValue({ requiresTwoFactor: false, accessToken: 'a', refreshToken: 'r' });

    await fillAndSubmit();

    expect(router.navigateByUrl).toHaveBeenCalledWith('/teams');
  });

  it('does not call the api when the form is invalid', async () => {
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement)
      .querySelector('form')!
      .dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(login).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelectorAll('[aria-invalid="true"]').length).toBe(2);
  });
});
