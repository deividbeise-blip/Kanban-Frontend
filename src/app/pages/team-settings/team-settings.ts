import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { AppPanel } from '../../components/app-panel/app-panel';
import { Button, ButtonVariant } from '../../components/button/button';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';
import { Icon } from '../../components/icon/icon';
import { Spinner } from '../../components/spinner/spinner';
import { TextField } from '../../components/text-field/text-field';
import { parseApiError } from '../../core/api/api-error';
import { InvitationsApi } from '../../core/api/invitations-api';
import { TeamsApi } from '../../core/api/teams-api';
import { AuthService } from '../../core/auth/auth.service';
import { FlashMessage } from '../../core/feedback/flash-messages';
import { applyServerErrors, errorMessage, focusFirstInvalid } from '../../core/forms/form-errors';
import { TeamInvitation } from '../../core/models/invitation.models';
import { Team, TeamMember } from '../../core/models/team.models';
import { TeamAccess } from '../../core/team/team-access';
import { isTeamMaster, loadTeamContext } from '../../core/team/team-context';
import { DangerZone } from './danger-zone';
import { MembersList } from './members-list';

/** Ação que espera confirmação no diálogo. */
interface PendingConfirm {
  title: string;
  message: string;
  confirmLabel: string;
  variant: ButtonVariant;
  action: () => Promise<void>;
}

/**
 * Configurações da equipe.
 * - Master: renomear, membros (tornar master / remover), convites, excluir equipe.
 * - Membro: lista de membros (só leitura) e "Sair da equipe".
 * As regras de exibição usam isMaster(), mas o backend continua sendo a fonte da verdade:
 * um 403 recarrega a tela (ou volta para /teams se o usuário perdeu o acesso).
 */
@Component({
  selector: 'app-team-settings',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    Alert,
    AppPanel,
    Button,
    ConfirmDialog,
    DangerZone,
    Icon,
    MembersList,
    Spinner,
    TextField,
  ],
  templateUrl: './team-settings.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TeamSettings implements OnInit {
  private readonly teamsApi = inject(TeamsApi);
  private readonly invitationsApi = inject(InvitationsApi);
  private readonly auth = inject(AuthService);
  private readonly teamAccess = inject(TeamAccess);
  private readonly title = inject(Title);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly teamId = Number(inject(ActivatedRoute).snapshot.paramMap.get('teamId'));

  protected readonly team = signal<Team | null>(null);
  protected readonly members = signal<TeamMember[]>([]);
  protected readonly invitations = signal<TeamInvitation[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);

  /** Feedback das ações (sucesso ou erro), mostrado no topo da tela. */
  protected readonly feedback = signal<FlashMessage | null>(null);

  protected readonly confirm = signal<PendingConfirm | null>(null);
  protected readonly confirming = signal(false);
  protected readonly busyUserId = signal<number | null>(null);
  protected readonly busyInvitationId = signal<number | null>(null);
  protected readonly renaming = signal(false);
  protected readonly inviting = signal(false);
  protected readonly deleting = signal(false);
  protected readonly renameSubmitted = signal(false);
  protected readonly inviteSubmitted = signal(false);

  protected readonly currentUserId = computed(() => this.auth.user()?.id ?? null);
  protected readonly isMaster = computed(() => isTeamMaster(this.team(), this.auth.user()));

  protected readonly renameForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
  });
  protected readonly inviteForm = this.fb.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
  });

  ngOnInit(): void {
    this.load();
  }

  /** Carrega equipe + membros e, para o master, os convites pendentes. */
  protected async load(): Promise<void> {
    this.loadError.set(null);
    try {
      const context = await loadTeamContext(this.teamsApi, this.teamId);
      if (!context) {
        await this.teamAccess.lostAccess();
        return;
      }
      this.team.set(context.team);
      this.members.set(context.members);
      this.renameForm.reset({ name: context.team.name });
      this.title.setTitle(`Configurações de ${context.team.name} | Kanban`);
      this.invitations.set(
        this.isMaster()
          ? await firstValueFrom(this.invitationsApi.pendingForTeam(this.teamId))
          : [],
      );
    } catch (err) {
      if (this.teamAccess.isForbidden(err)) {
        await this.teamAccess.lostAccess();
        return;
      }
      this.loadError.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  // ---------- Renomear (master) ----------

  protected renameError(): string | null {
    const control = this.renameForm.controls.name;
    return control.touched || this.renameSubmitted() ? errorMessage(control) : null;
  }

  protected async rename(): Promise<void> {
    this.renameSubmitted.set(true);
    if (this.renameForm.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }
    const name = this.renameForm.getRawValue().name.trim();
    this.renaming.set(true);
    this.feedback.set(null);
    try {
      const team = await firstValueFrom(this.teamsApi.rename(this.teamId, name));
      this.team.set(team);
      this.renameForm.reset({ name: team.name });
      this.renameSubmitted.set(false);
      this.title.setTitle(`Configurações de ${team.name} | Kanban`);
      this.feedback.set({ kind: 'success', text: 'Nome da equipe atualizado.' });
    } catch (err) {
      const apiError = parseApiError(err);
      if (!applyServerErrors(this.renameForm, apiError.fieldErrors)) {
        await this.showActionError(err);
      }
    } finally {
      this.renaming.set(false);
    }
  }

  // ---------- Membros (master) ----------

  protected askMakeMaster(member: TeamMember): void {
    this.confirm.set({
      title: 'Tornar master?',
      message:
        `${member.userName} passará a ser o master da equipe. Você continua como membro, ` +
        'mas perde as ações de master (criar e editar tasks, gerenciar membros e convites).',
      confirmLabel: 'Tornar master',
      variant: 'light',
      action: async () => {
        this.busyUserId.set(member.userId);
        try {
          await firstValueFrom(this.teamsApi.transferMaster(this.teamId, member.userId));
          // Recarrega: agora a tela mostra a visão de membro comum.
          await this.load();
          this.feedback.set({
            kind: 'success',
            text: `${member.userName} agora é o master da equipe.`,
          });
        } finally {
          this.busyUserId.set(null);
        }
      },
    });
  }

  protected askRemove(member: TeamMember): void {
    this.confirm.set({
      title: 'Remover membro?',
      message:
        `${member.userName} será removido(a) da equipe e deixará de ver o board. ` +
        'As tasks dessa pessoa podem ficar sem responsável.',
      confirmLabel: 'Remover',
      variant: 'danger',
      action: async () => {
        this.busyUserId.set(member.userId);
        try {
          await firstValueFrom(this.teamsApi.removeMember(this.teamId, member.userId));
          this.members.update((list) => list.filter((m) => m.userId !== member.userId));
          this.feedback.set({
            kind: 'success',
            text: `${member.userName} foi removido(a) da equipe.`,
          });
        } finally {
          this.busyUserId.set(null);
        }
      },
    });
  }

  // ---------- Convites (master) ----------

  protected inviteError(): string | null {
    const control = this.inviteForm.controls.email;
    return control.touched || this.inviteSubmitted() ? errorMessage(control) : null;
  }

  protected async invite(): Promise<void> {
    this.inviteSubmitted.set(true);
    if (this.inviteForm.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }
    const email = this.inviteForm.getRawValue().email.trim();
    this.inviting.set(true);
    this.feedback.set(null);
    try {
      const invitation = await firstValueFrom(this.invitationsApi.invite(this.teamId, email));
      this.invitations.update((list) => [...list, invitation]);
      this.inviteForm.reset();
      this.inviteSubmitted.set(false);
      this.feedback.set({ kind: 'success', text: `Convite enviado para ${email}.` });
    } catch (err) {
      const apiError = parseApiError(err);
      // 404: e-mail sem conta. 409: já é membro ou já tem convite pendente. Aviso embaixo do campo.
      if (apiError.status === 404 || apiError.status === 409) {
        applyServerErrors(this.inviteForm, {
          email:
            apiError.status === 404
              ? apiError.message || 'Este usuário não possui conta.'
              : apiError.message,
        });
        focusFirstInvalid(this.host.nativeElement);
      } else if (!applyServerErrors(this.inviteForm, apiError.fieldErrors)) {
        await this.showActionError(err);
      }
    } finally {
      this.inviting.set(false);
    }
  }

  protected async cancelInvitation(invitation: TeamInvitation): Promise<void> {
    this.busyInvitationId.set(invitation.id);
    this.feedback.set(null);
    try {
      await firstValueFrom(this.invitationsApi.cancel(this.teamId, invitation.id));
      this.invitations.update((list) => list.filter((inv) => inv.id !== invitation.id));
      this.feedback.set({
        kind: 'success',
        text: `Convite para ${invitation.invitedUserEmail} cancelado.`,
      });
    } catch (err) {
      await this.showActionError(err);
    } finally {
      this.busyInvitationId.set(null);
    }
  }

  // ---------- Sair / excluir ----------

  protected askLeave(): void {
    const team = this.team();
    // O master precisa transferir o papel antes (o backend responderia 409).
    if (!team || this.isMaster()) {
      return;
    }
    this.confirm.set({
      title: 'Sair da equipe?',
      message: `Você deixará de ver o board de "${team.name}". Para voltar, vai precisar de um novo convite.`,
      confirmLabel: 'Sair da equipe',
      variant: 'danger',
      action: async () => {
        await firstValueFrom(this.teamsApi.leave(this.teamId));
        await this.teamAccess.backToTeams('success', `Você saiu da equipe "${team.name}".`);
      },
    });
  }

  protected async deleteTeam(): Promise<void> {
    const team = this.team();
    if (!team) {
      return;
    }
    this.deleting.set(true);
    this.feedback.set(null);
    try {
      await firstValueFrom(this.teamsApi.delete(this.teamId));
      await this.teamAccess.backToTeams('success', `A equipe "${team.name}" foi excluída.`);
    } catch (err) {
      await this.showActionError(err);
    } finally {
      this.deleting.set(false);
    }
  }

  // ---------- Diálogo de confirmação ----------

  protected async runConfirmed(): Promise<void> {
    const pending = this.confirm();
    if (!pending) {
      return;
    }
    this.confirming.set(true);
    this.feedback.set(null);
    try {
      await pending.action();
    } catch (err) {
      await this.showActionError(err);
    } finally {
      this.confirming.set(false);
      // Fecha só depois da ação e do recarregamento: o diálogo devolve o foco
      // ao botão que o abriu (ou ao conteúdo, se a linha sumiu).
      this.confirm.set(null);
    }
  }

  protected cancelConfirm(): void {
    if (!this.confirming()) {
      this.confirm.set(null);
    }
  }

  /** Mostra o erro de uma ação. Em 403 recarrega: o papel pode ter mudado (ou o acesso, acabado). */
  private async showActionError(err: unknown): Promise<void> {
    this.feedback.set({ kind: 'error', text: parseApiError(err).message });
    if (this.teamAccess.isForbidden(err)) {
      await this.load();
    }
  }
}
