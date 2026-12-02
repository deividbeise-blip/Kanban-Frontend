import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Register } from './register';

describe('Register', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  function type(input: HTMLInputElement, value: string) {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('shows the 409 message under the e-mail field', async () => {
    const fixture = TestBed.createComponent(Register);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const [name, email, password, confirm] = Array.from(el.querySelectorAll('input'));
    type(name, 'Ana');
    type(email, 'ana@exemplo.com');
    type(password, '12345678');
    type(confirm, '12345678');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    TestBed.inject(HttpTestingController)
      .expectOne('/api/users/register')
      .flush({ message: 'Email já cadastrado.' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();

    const errorId = email.getAttribute('aria-describedby')!;
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector(`#${errorId}`)?.textContent).toContain('Email já cadastrado.');
  });

  it('blocks submit when the passwords differ', async () => {
    const fixture = TestBed.createComponent(Register);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const [name, email, password, confirm] = Array.from(el.querySelectorAll('input'));
    type(name, 'Ana');
    type(email, 'ana@exemplo.com');
    type(password, '12345678');
    type(confirm, '87654321');
    vi.spyOn(TestBed.inject(Router), 'navigate');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    TestBed.inject(HttpTestingController).expectNone('/api/users/register');
    expect(el.textContent).toContain('As senhas não conferem.');
  });
});
