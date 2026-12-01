import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { AppPanel } from '../../components/app-panel/app-panel';
import { Spinner } from '../../components/spinner/spinner';
import { TaskForm, TaskFormValue } from '../../components/task-form/task-form';
import { parseApiError } from '../../core/api/api-error';
import { TasksApi } from '../../core/api/tasks-api';
import { TeamsApi } from '../../core/api/teams-api';
import { AuthService } from '../../core/auth/auth.service';
import { Task } from '../../core/models/task.models';
import { isTeamMaster, loadTeamContext, TeamContext } from '../../core/team/team-context';

/** Editar task (só o master): título, descrição e responsável. O status muda no board. */
@Component({
  selector: 'app-edit-task',
  imports: [RouterLink, Alert, AppPanel, Spinner, TaskForm],
  templateUrl: './edit-task.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EditTask implements OnInit {
  private readonly teamsApi = inject(TeamsApi);
  private readonly tasksApi = inject(TasksApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly params = inject(ActivatedRoute).snapshot.paramMap;

  protected readonly teamId = Number(this.params.get('teamId'));
  private readonly taskId = Number(this.params.get('taskId'));

  protected readonly context = signal<TeamContext | null>(null);
  protected readonly task = signal<Task | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fieldErrors = signal<Record<string, string>>({});

  protected readonly isMaster = computed(() =>
    isTeamMaster(this.context()?.team, this.auth.user()),
  );

  async ngOnInit(): Promise<void> {
    try {
      // Não há GET /tasks/{id}: buscamos as tasks da equipe e filtramos.
      const [context, tasks] = await Promise.all([
        loadTeamContext(this.teamsApi, this.teamId),
        firstValueFrom(this.tasksApi.byTeam(this.teamId)),
      ]);
      const task = tasks.find((t) => t.id === this.taskId) ?? null;
      if (!context || !task) {
        this.loadError.set('Task não encontrada.');
      }
      this.context.set(context);
      this.task.set(task);
    } catch (err) {
      this.loadError.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  protected async update(value: TaskFormValue): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.tasksApi.update(this.taskId, value));
      await this.router.navigate(['/teams', this.teamId]);
    } catch (err) {
      const apiError = parseApiError(err);
      this.fieldErrors.set(apiError.fieldErrors);
      if (Object.keys(apiError.fieldErrors).length === 0) {
        this.error.set(apiError.message);
      }
    } finally {
      this.saving.set(false);
    }
  }

  protected backToBoard(): void {
    this.router.navigate(['/teams', this.teamId]);
  }
}
