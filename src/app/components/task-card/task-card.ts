import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { Task, TASK_STATUSES, TaskStatus } from '../../core/models/task.models';
import { Icon } from '../icon/icon';

/**
 * Card de uma task no board: título, descrição e responsável.
 * - "Mover para" (todos os membros): alternativa ao arrastar, acessível pelo teclado.
 * - Editar/Excluir: qualquer membro da equipe.
 * - Única regra de master no card: só ele pode escolher "Done" (`canMoveToDone`).
 */
@Component({
  selector: 'app-task-card',
  imports: [Icon],
  templateUrl: './task-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
    '[attr.data-testid]': "'task-card-' + task().id",
  },
})
export class TaskCard {
  readonly task = input.required<Task>();
  /** Só o master pode mover para "Done" (RN02). */
  readonly canMoveToDone = input(false, { transform: booleanAttribute });
  /** Enquanto uma ação desta task está em andamento. */
  readonly busy = input(false, { transform: booleanAttribute });

  readonly edit = output<Task>();
  readonly remove = output<Task>();
  readonly move = output<{ task: Task; status: TaskStatus }>();

  protected readonly statuses = TASK_STATUSES;
  protected readonly selectId = computed(() => `move-task-${this.task().id}`);

  /** Iniciais do responsável para o "avatar". */
  protected readonly initials = computed(() =>
    (this.task().userName ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join(''),
  );

  protected onMove(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const status = select.value as TaskStatus;
    // Volta o select para o status atual: quem decide a coluna é o board, após o backend responder.
    select.value = this.task().status;
    if (status !== this.task().status) {
      this.move.emit({ task: this.task(), status });
    }
  }
}
