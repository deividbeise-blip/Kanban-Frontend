import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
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
import { isTeamMaster } from '../../core/team/team-context';
import { BOARD_COLUMNS } from './board-columns';

@Component({
  selector: 'app-board',
  imports: [RouterLink, Alert, Button, ConfirmDialog, Icon, Spinner, TaskCard],
  templateUrl: './board.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Board {
  private readonly teamsApi = inject(TeamsApi);
  private readonly tasksApi = inject(TasksApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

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
        this.loadError.set('Equipe não encontrada ou você não faz parte dela.');
        return;
      }
      this.team.set(team);
      this.tasks.set(tasks);
    } catch (err) {
      const apiError = parseApiError(err);
      this.loadError.set(
        apiError.status === 403 ? 'Você não faz parte desta equipe.' : apiError.message,
      );
    } finally {
      this.loading.set(false);
    }
  }

  /** Busca as tasks de novo (depois de cada ação). */
  protected async refreshTasks(): Promise<void> {
    try {
      this.tasks.set(await firstValueFrom(this.tasksApi.byTeam(this.teamId)));
    } catch (err) {
      this.actionError.set(parseApiError(err).message);
    }
  }

  protected async moveTask({ task, status }: { task: Task; status: TaskStatus }): Promise<void> {
    if (status === 'Done' && !this.isMaster()) {
      this.actionError.set('Só o master pode mover uma task para "Done".');
      return;
    }
    this.actionError.set(null);
    this.setBusy(task.id, true);
    try {
      await firstValueFrom(this.tasksApi.updateStatus(task.id, status));
    } catch (err) {
      this.actionError.set(parseApiError(err).message);
    } finally {
      this.setBusy(task.id, false);
      await this.refreshTasks();
    }
  }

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
