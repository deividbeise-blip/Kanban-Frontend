import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { Button } from '../../components/button/button';
import { GoogleSignIn } from '../../components/google-sign-in/google-sign-in';
import { AuthCard } from '../../components/auth-card/auth-card';
import { PasswordField } from '../../components/password-field/password-field';
import { TextField } from '../../components/text-field/text-field';
import { parseApiError } from '../../core/api/api-error';
import { UsersApi } from '../../core/api/users-api';
import {
  applyServerErrors,
  errorMessage,
  focusFirstInvalid,
  matchFields,
} from '../../core/forms/form-errors';

type Field = 'name' | 'email' | 'password' | 'confirmPassword';

@Component({
  selector: 'app-register',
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
  templateUrl: './register.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Register {
  private readonly usersApi = inject(UsersApi);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  // Mesmas regras do backend: name ≤ 100, email ≤ 150, password de 8 a 72.
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      name: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
      password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
      // Só existe no front: o backend recebe a senha uma vez.
      confirmPassword: ['', Validators.required],
    },
    { validators: matchFields('password', 'confirmPassword') },
  );

  protected readonly loading = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);

  protected errorFor(field: Field): string | null {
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

    const { name, email, password } = this.form.getRawValue();
    this.loading.set(true);
    try {
      await firstValueFrom(
        this.usersApi.register({ name: name.trim(), email: email.trim(), password }),
      );
      await this.router.navigate(['/login'], {
        state: { email: email.trim(), notice: 'Conta criada! Entre com seu e-mail e senha.' },
      });
    } catch (err) {
      const apiError = parseApiError(err);
      if (apiError.status === 409) {
        // E-mail repetido: o aviso aparece embaixo do campo de e-mail.
        applyServerErrors(this.form, { email: apiError.message });
      } else if (!applyServerErrors(this.form, apiError.fieldErrors)) {
        this.error.set(apiError.message);
      }
      focusFirstInvalid(this.host.nativeElement);
    } finally {
      this.loading.set(false);
    }
  }
}
