import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Alert } from '../../components/alert/alert';
import { Button } from '../../components/button/button';
import { GoogleSignIn } from '../../components/google-sign-in/google-sign-in';
import { AuthCard } from '../../components/auth-card/auth-card';
import { PasswordField } from '../../components/password-field/password-field';
import { TextField } from '../../components/text-field/text-field';
import { parseApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { safeReturnUrl } from '../../core/auth/return-url';
import { errorMessage, focusFirstInvalid } from '../../core/forms/form-errors';

/** Dados que outras telas podem mandar para o login via history.state. */
interface LoginPageState {
  email?: string;
  notice?: string;
}

@Component({
  selector: 'app-login',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Alert,
    Button,
    GoogleSignIn,
    AuthCard,
    PasswordField,
    TextField,
  ],
  templateUrl: './login.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly pageState = (inject(Location).getState() ?? {}) as LoginPageState;

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: [
      this.pageState.email ?? '',
      [Validators.required, Validators.email, Validators.maxLength(150)],
    ],
    password: ['', Validators.required],
  });

  protected readonly loading = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Aviso vindo de outra tela (ex.: "Conta criada!"). */
  protected readonly notice = signal<string | null>(this.pageState.notice ?? null);

  protected errorFor(field: 'email' | 'password'): string | null {
    const control = this.form.controls[field];
    return control.touched || this.submitted() ? errorMessage(control) : null;
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }

    const { email, password } = this.form.getRawValue();
    const returnUrl = safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
    this.loading.set(true);
    try {
      const response = await this.auth.login(email.trim(), password);
      if (response.requiresTwoFactor) {
        // Só o e-mail vai para a próxima tela (nunca a senha). O state não aparece na URL.
        await this.router.navigate(['/verify-2fa'], {
          state: { email: email.trim(), returnUrl, message: response.message },
        });
      } else {
        await this.router.navigateByUrl(returnUrl);
      }
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }
}
