import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Spinner } from '../../components/spinner/spinner';
import { TeamMember } from '../../core/models/team.models';

/**
 * Lista de membros da equipe.
 * O master vê "Tornar master" e "Remover" nas linhas dos outros membros (nunca na própria);
 * os demais veem a lista só para leitura.
 */
@Component({
  selector: 'app-members-list',
  imports: [Spinner],
  templateUrl: './members-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MembersList {
  readonly members = input.required<TeamMember[]>();
  readonly masterId = input.required<number>();
  readonly currentUserId = input<number | null>(null);
  /** O usuário logado é o master (mostra as ações). */
  readonly canManage = input(false);
  /** userId com ação em andamento. */
  readonly busyUserId = input<number | null>(null);

  readonly makeMaster = output<TeamMember>();
  readonly remove = output<TeamMember>();

  /** Master primeiro, depois em ordem alfabética. */
  protected readonly sorted = computed(() =>
    [...this.members()].sort((a, b) => {
      if (a.userId === this.masterId()) return -1;
      if (b.userId === this.masterId()) return 1;
      return a.userName.localeCompare(b.userName, 'pt-BR');
    }),
  );

  protected showActions(member: TeamMember): boolean {
    return this.canManage() && member.userId !== this.currentUserId();
  }
}
