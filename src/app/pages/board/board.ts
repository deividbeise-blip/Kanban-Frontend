import { CdkDrag, CdkDragDrop, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom, forkJoin } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { Button } from '../../components/button/button';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';
import { Icon } from '../../components/icon/icon';
import { Spinner } from '../../components/spinner/spinner';
import { TaskCard } from '../../components/task-card/task-card';
import { parseApiError } from '../../core/api/api-error';
import { TasksApi } from '../../core/api/tasks-api';
import { TeamsApi } from '../../core/api/teams-api';
import { AuthService } from '../../core/auth/auth.service';
import { Task, TaskStatus } from '../../core/models/task.models';
import { Team } from '../../core/models/team.models';
import { TeamAccess } from '../../core/team/team-access';
import { isTeamMaster } from '../../core/team/team-context';
import { BOARD_COLUMNS } from './board-columns';

@Component({
  selector: 'app-board',
  imports: [
    RouterLink,
    CdkDrag,
    CdkDropList,
    CdkDropListGroup,
    Alert,
    Button,
    ConfirmDialog,
    Icon,
    Spinner,
    TaskCard,
  ],
  templateUrl: './board.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Board {
  private readonly teamsApi = inject(TeamsApi);
  private readonly tasksApi = inject(TasksApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly teamAccess = inject(TeamAccess);

  protected teamId = 0;
  protected readonly team = signal<Team | null>(null);
  protected readonly tasks = signal<Task[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  /** Erro de uma ação (mover, excluir...). O board continua na tela. */
  protected readonly actionError = signal<string | null>(null);
  /** ids das tasks com uma requisição em andamento. */
  protected readonly busyIds = signal<ReadonlySet<number>>(new Set());
  protected readonly taskToDelete = signal<Task | null>(null);
  protected readonly deleting = signal(false);

  protected readonly deleteMessage = computed(
    () =>
      `A task "${this.taskToDelete()?.title ?? ''}" será excluída. Essa ação não pode ser desfeita.`,
  );

  protected readonly isMaster = computed(() => isTeamMaster(this.team(), this.auth.user()));

  /** As 4 colunas com as tasks de cada status (recalcula sozinho quando `tasks` muda). */
  protected readonly columns = computed(() =>
    BOARD_COLUMNS.map((column) => ({
      ...column,
      tasks: this.tasks().filter((task) => task.status === column.status),
    })),
  );

  constructor() {
    // Ao trocar de equipe (/teams/1 -> /teams/2) o componente é reaproveitado,
    // então escutamos o parâmetro da rota em vez de ler só uma vez.
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        this.teamId = Number(params.get('teamId'));
        this.load();
      });
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.loadError.set(null);
    this.actionError.set(null);
    try {
      const { team, tasks } = await firstValueFrom(
        forkJoin({
          team: this.teamsApi.findMine(this.teamId),
          tasks: this.tasksApi.byTeam(this.teamId),
        }),
      );
      if (!team) {
        // A equipe sumiu de /teams/mine: o usuário foi removido (ou ela foi excluída).
        await this.teamAccess.lostAccess();
        return;
      }
      this.team.set(team);
      this.tasks.set(tasks);
      // A rota define "Board | Kanban"; com a equipe carregada, mostramos o nome dela na aba.
      this.title.setTitle(`${team.name} | Kanban`);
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

  /** Busca as tasks de novo (depois de cada ação). */
  protected async refreshTasks(): Promise<void> {
    try {
      this.tasks.set(await firstValueFrom(this.tasksApi.byTeam(this.teamId)));
    } catch (err) {
      // 403 ao ler as tasks: o usuário foi removido da equipe enquanto estava no board.
      if (this.teamAccess.isForbidden(err)) {
        await this.teamAccess.lostAccess();
        return;
      }
      this.actionError.set(parseApiError(err).message);
    }
  }

  /**
   * Muda o status com atualização otimista: a task já aparece na coluna nova e, se o
   * backend recusar (ex.: 403 ao mover para "Done" sem ser master), volta para a coluna antiga.
   */
  protected async moveTask({ task, status }: { task: Task; status: TaskStatus }): Promise<void> {
    if (status === task.status) {
      return;
    }
    if (status === 'Done' && !this.isMaster()) {
      this.actionError.set('Só o master pode mover uma task para "Done".');
      return;
    }
    this.actionError.set(null);
    this.setStatus(task.id, status);
    this.setBusy(task.id, true);
    try {
      await firstValueFrom(this.tasksApi.updateStatus(task.id, status));
    } catch (err) {
      // Rollback: só desta task, para não desfazer outras mudanças feitas enquanto isso.
      this.setStatus(task.id, task.status);
      this.actionError.set(parseApiError(err).message);
    } finally {
      this.setBusy(task.id, false);
      await this.refreshTasks();
    }
  }

  /**
   * Drag and drop (Angular CDK). Cada coluna é um cdkDropList cujo `data` é o status;
   * cada card é um cdkDrag cujo `data` é a task. Soltar em outra coluna = mudar o status.
   * A ordem dentro da coluna não existe no backend, então reordenar na mesma coluna é ignorado.
   */
  protected onDrop(event: CdkDragDrop<TaskStatus, TaskStatus, Task>): void {
    if (event.previousContainer === event.container) {
      return;
    }
    this.moveTask({ task: event.item.data, status: event.container.data });
  }

  /**
   * Chamado pelo CDK enquanto arrasta: diz se a coluna aceita o card.
   * Arrow function para manter o `this` (o CDK chama a função "solta").
   */
  protected readonly canDropInto = (_drag: CdkDrag<Task>, drop: CdkDropList<TaskStatus>) =>
    drop.data !== 'Done' || this.isMaster();

  protected editTask(task: Task): void {
    this.router.navigate(['/teams', this.teamId, 'tasks', task.id, 'edit']);
  }

  protected askDelete(task: Task): void {
    this.taskToDelete.set(task);
  }

  protected cancelDelete(): void {
    this.taskToDelete.set(null);
  }

  protected async confirmDelete(): Promise<void> {
    const task = this.taskToDelete();
    if (!task) {
      return;
    }
    this.deleting.set(true);
    this.actionError.set(null);
    try {
      await firstValueFrom(this.tasksApi.delete(task.id));
    } catch (err) {
      this.actionError.set(parseApiError(err).message);
    } finally {
      this.deleting.set(false);
      this.taskToDelete.set(null);
      await this.refreshTasks();
    }
  }

  protected isBusy(task: Task): boolean {
    return this.busyIds().has(task.id);
  }

  private setStatus(taskId: number, status: TaskStatus): void {
    this.tasks.update((tasks) =>
      tasks.map((task) => (task.id === taskId ? { ...task, status } : task)),
    );
  }

  private setBusy(taskId: number, busy: boolean): void {
    this.busyIds.update((ids) => {
      const next = new Set(ids);
      if (busy) {
        next.add(taskId);
      } else {
        next.delete(taskId);
      }
      return next;
    });
  }
}
