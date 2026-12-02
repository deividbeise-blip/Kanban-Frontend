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
import { isTeamMaster, loadTeamContext, TeamContext } from '../../core/team/team-context';

/** "Nova Issue": só o master da equipe cria tasks (RN01). */
@Component({
  selector: 'app-new-task',
  imports: [RouterLink, Alert, AppPanel, Spinner, TaskForm],
  templateUrl: './new-task.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewTask implements OnInit {
  private readonly teamsApi = inject(TeamsApi);
  private readonly tasksApi = inject(TasksApi);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly teamId = Number(inject(ActivatedRoute).snapshot.paramMap.get('teamId'));

  protected readonly context = signal<TeamContext | null>(null);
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
      const context = await loadTeamContext(this.teamsApi, this.teamId);
      if (!context) {
        this.loadError.set('Equipe não encontrada ou você não faz parte dela.');
      }
      this.context.set(context);
    } catch (err) {
      this.loadError.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }

  protected async create(value: TaskFormValue): Promise<void> {
    this.saving.set(true);
    this.error.set(null);
    try {
      // Sem status: o backend cria em "To do".
      await firstValueFrom(this.tasksApi.create({ ...value, teamId: this.teamId }));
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
