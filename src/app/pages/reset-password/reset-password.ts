import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { Button } from '../../components/button/button';
import { GlassCard } from '../../components/glass-card/glass-card';
import { Logo } from '../../components/logo/logo';
import { PasswordField } from '../../components/password-field/password-field';
import { AuthApi } from '../../core/api/auth-api';
import { parseApiError } from '../../core/api/api-error';
import {
  applyServerErrors,
  errorMessage,
  focusFirstInvalid,
  matchFields,
} from '../../core/forms/form-errors';

/**
 * Aberta pelo link do e-mail: /reset-password?token=...
 * Não pede e-mail: o token já identifica o usuário. Fica acessível mesmo logado.
 */
@Component({
  selector: 'app-reset-password',
  imports: [ReactiveFormsModule, RouterLink, Alert, Button, GlassCard, Logo, PasswordField],
  templateUrl: './reset-password.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ResetPassword {
  private readonly authApi = inject(AuthApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token');

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: matchFields('newPassword', 'confirmPassword') },
  );

  protected readonly loading = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Token inválido, usado ou expirado (401): precisa pedir outro link. */
  protected readonly tokenRejected = signal(false);
  protected readonly done = signal(false);

  protected errorFor(field: 'newPassword' | 'confirmPassword'): string | null {
    const control = this.form.controls[field];
    return control.touched || this.submitted() ? errorMessage(control) : null;
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    if (!this.token) {
      return;
    }
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }

    this.loading.set(true);
    try {
      await firstValueFrom(
        this.authApi.resetPassword({
          token: this.token,
          newPassword: this.form.getRawValue().newPassword,
        }),
      );
      this.done.set(true);
    } catch (err) {
      const apiError = parseApiError(err);
      if (apiError.status === 401) {
        this.tokenRejected.set(true);
      }
      if (!applyServerErrors(this.form, apiError.fieldErrors)) {
        this.error.set(apiError.message);
      }
    } finally {
      this.loading.set(false);
    }
  }
}
