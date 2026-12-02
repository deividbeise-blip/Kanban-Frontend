import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { AppPanel } from '../../components/app-panel/app-panel';
import { Button } from '../../components/button/button';
import { Icon } from '../../components/icon/icon';
import { TextField } from '../../components/text-field/text-field';
import { parseApiError } from '../../core/api/api-error';
import { InvitationsApi } from '../../core/api/invitations-api';
import { TeamsApi } from '../../core/api/teams-api';
import { applyServerErrors, errorMessage, focusFirstInvalid } from '../../core/forms/form-errors';
import { Team } from '../../core/models/team.models';

/**
 * Cria a equipe e convida membros por e-mail.
 * 1. POST /teams (uma vez só; se algum convite falhar, a equipe já existe e não é recriada).
 * 2. POST /teams/{id}/invitations para cada e-mail preenchido.
 * Convites que falham ficam na lista com o aviso embaixo do campo; os enviados saem da lista.
 */
@Component({
  selector: 'app-create-team',
  imports: [ReactiveFormsModule, RouterLink, Alert, AppPanel, Button, Icon, TextField],
  templateUrl: './create-team.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CreateTeam {
  private readonly teamsApi = inject(TeamsApi);
  private readonly invitationsApi = inject(InvitationsApi);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly form = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    // FormArray = lista dinâmica de campos (um por e-mail)
    emails: this.fb.array([this.emailControl()]),
  });

  protected readonly loading = signal(false);
  protected readonly submitted = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Equipe já criada nesta tela (para não criar de novo ao reenviar convites). */
  protected readonly createdTeam = signal<Team | null>(null);
  protected readonly invitedEmails = signal<string[]>([]);

  protected get emails() {
    return this.form.controls.emails;
  }

  protected nameError(): string | null {
    const control = this.form.controls.name;
    return control.touched || this.submitted() ? errorMessage(control) : null;
  }

  protected emailError(control: FormControl<string>): string | null {
    return control.touched || this.submitted() ? errorMessage(control) : null;
  }

  protected addEmail(): void {
    this.emails.push(this.emailControl());
    // Leva o foco ao campo novo (o último da lista).
    setTimeout(() =>
      this.host.nativeElement
        .querySelector<HTMLInputElement>('[data-email-row]:last-of-type input')
        ?.focus(),
    );
  }

  protected removeEmail(index: number): void {
    this.emails.removeAt(index);
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    this.error.set(null);
    this.markDuplicates();
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }

    this.loading.set(true);
    try {
      const team = this.createdTeam() ?? (await this.createTeam());
      if (!team) {
        return;
      }
      const allSent = await this.sendInvitations(team);
      if (allSent) {
        await this.router.navigate(['/teams', team.id]);
      } else {
        this.error.set(
          'A equipe foi criada, mas alguns convites não foram enviados. ' +
            'Corrija ou remova os e-mails marcados e tente de novo.',
        );
        focusFirstInvalid(this.host.nativeElement);
      }
    } finally {
      this.loading.set(false);
    }
  }

  protected goToBoard(): void {
    const team = this.createdTeam();
    if (team) {
      this.router.navigate(['/teams', team.id]);
    }
  }

  private async createTeam(): Promise<Team | null> {
    try {
      const team = await firstValueFrom(
        this.teamsApi.create({ name: this.form.controls.name.value.trim() }),
      );
      this.createdTeam.set(team);
      this.form.controls.name.disable();
      return team;
    } catch (err) {
      const apiError = parseApiError(err);
      if (!applyServerErrors(this.form, apiError.fieldErrors)) {
        this.error.set(apiError.message);
      }
      return null;
    }
  }

  /** Envia os convites em paralelo. Retorna true se todos deram certo. */
  private async sendInvitations(team: Team): Promise<boolean> {
    const pending = this.emails.controls
      .map((control) => ({ control, email: control.value.trim() }))
      .filter(({ email }) => email !== '');

    const results = await Promise.all(
      pending.map(async ({ control, email }) => {
        try {
          await firstValueFrom(this.invitationsApi.invite(team.id, email));
          return { control, email, ok: true };
        } catch (err) {
          const apiError = parseApiError(err);
          // 404: e-mail sem conta. 409: já é membro ou já tem convite pendente.
          const message =
            apiError.status === 404
              ? apiError.message || 'Este usuário não possui conta.'
              : apiError.message;
          control.setErrors({ server: message });
          control.markAsTouched();
          return { control, email, ok: false };
        }
      }),
    );

    const sent = results.filter((r) => r.ok);
    this.invitedEmails.update((list) => [...list, ...sent.map((r) => r.email)]);
    // Remove da lista os e-mails já convidados (de trás para frente para não bagunçar os índices).
    for (const { control } of sent.reverse()) {
      this.emails.removeAt(this.emails.controls.indexOf(control));
    }
    return sent.length === results.length;
  }

  /** Marca e-mails repetidos na lista. */
  private markDuplicates(): void {
    const seen = new Set<string>();
    for (const control of this.emails.controls) {
      const email = control.value.trim().toLowerCase();
      if (email && seen.has(email)) {
        control.setErrors({ server: 'Este e-mail já está na lista.' });
      }
      seen.add(email);
    }
  }

  private emailControl(): FormControl<string> {
    return this.fb.control('', [Validators.email, Validators.maxLength(150)]);
  }
}
