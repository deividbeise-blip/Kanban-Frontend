import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { Button } from '../../components/button/button';
import { GlassCard } from '../../components/glass-card/glass-card';
import { Logo } from '../../components/logo/logo';
import { TextField } from '../../components/text-field/text-field';
import { AuthApi } from '../../core/api/auth-api';
import { parseApiError } from '../../core/api/api-error';
import { AuthService } from '../../core/auth/auth.service';
import { safeReturnUrl } from '../../core/auth/return-url';
import { errorMessage, focusFirstInvalid } from '../../core/forms/form-errors';

/** O que o login manda para esta tela via history.state (nunca a senha). */
interface TwoFactorState {
  email?: string;
  returnUrl?: string;
  message?: string;
}

/** Tempo mínimo entre envios do código (regra do backend: 429 antes de 60 s). */
const RESEND_COOLDOWN_SECONDS = 60;

@Component({
  selector: 'app-verify-two-factor',
  imports: [ReactiveFormsModule, RouterLink, Alert, Button, GlassCard, Logo, TextField],
  templateUrl: './verify-two-factor.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VerifyTwoFactor {
  private readonly auth = inject(AuthService);
  private readonly authApi = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly pageState = (inject(Location).getState() ?? {}) as TwoFactorState;

  protected readonly email = this.pageState.email ?? '';

  protected readonly form = inject(NonNullableFormBuilder).group({
    code: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]],
  });

  protected readonly loading = signal(false);
  protected readonly resending = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly info = signal<string | null>(
    this.pageState.message ?? 'Enviamos um código de 6 dígitos para o seu e-mail.',
  );
  /** Segundos até poder reenviar. O código acabou de ser enviado pelo login, então começa em 60. */
  protected readonly secondsLeft = signal(RESEND_COOLDOWN_SECONDS);

  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    // Abriu a tela direto (sem passar pelo login): não sabemos o e-mail, volta ao login.
    if (!this.email) {
      this.router.navigateByUrl('/login', { replaceUrl: true });
      return;
    }
    this.startCooldown();
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  protected codeError(): string | null {
    const control = this.form.controls.code;
    return control.touched || this.submitted()
      ? errorMessage(control, { pattern: 'Digite os 6 números do código.' })
      : null;
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }

    this.loading.set(true);
    try {
      await this.auth.verifyTwoFactor(this.email, this.form.getRawValue().code);
      await this.router.navigateByUrl(safeReturnUrl(this.pageState.returnUrl));
    } catch (err) {
      // Código errado/expirado -> 401 (o backend invalida o código após 5 erros).
      this.error.set(parseApiError(err).message);
      this.form.controls.code.reset();
    } finally {
      this.loading.set(false);
    }
  }

  protected async resend(): Promise<void> {
    if (this.secondsLeft() > 0 || this.resending()) {
      return;
    }
    this.error.set(null);
    this.resending.set(true);
    try {
      const response = await firstValueFrom(this.authApi.resendTwoFactor(this.email));
      this.info.set(response.message || 'Enviamos um novo código para o seu e-mail.');
      this.startCooldown();
    } catch (err) {
      const apiError = parseApiError(err);
      this.error.set(apiError.message);
      // 429: pedimos cedo demais. Reinicia o contador para o usuário esperar.
      if (apiError.status === 429) {
        this.startCooldown();
      }
    } finally {
      this.resending.set(false);
    }
  }

  private startCooldown(): void {
    clearInterval(this.timer);
    this.secondsLeft.set(RESEND_COOLDOWN_SECONDS);
    this.timer = setInterval(() => {
      this.secondsLeft.update((s) => Math.max(0, s - 1));
      if (this.secondsLeft() === 0) {
        clearInterval(this.timer);
      }
    }, 1000);
  }
}
