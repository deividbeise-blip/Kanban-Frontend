import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { Button } from '../../components/button/button';
import { GlassCard } from '../../components/glass-card/glass-card';
import { Logo } from '../../components/logo/logo';
import { TextField } from '../../components/text-field/text-field';
import { AuthApi } from '../../core/api/auth-api';
import { parseApiError } from '../../core/api/api-error';
import { errorMessage, focusFirstInvalid } from '../../core/forms/form-errors';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink, Alert, Button, GlassCard, Logo, TextField],
  templateUrl: './forgot-password.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ForgotPassword {
  private readonly authApi = inject(AuthApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
  });

  protected readonly loading = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  /** O backend responde 200 sempre (não revela se o e-mail existe); mostramos a mensagem dele. */
  protected readonly success = signal<string | null>(null);

  protected emailError(): string | null {
    const control = this.form.controls.email;
    return control.touched || this.submitted() ? errorMessage(control) : null;
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    this.success.set(null);
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }

    this.loading.set(true);
    try {
      const response = await firstValueFrom(
        this.authApi.forgotPassword(this.form.getRawValue().email.trim()),
      );
      this.success.set(
        response.message ||
          'Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.',
      );
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }
}
