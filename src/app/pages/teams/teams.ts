import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Alert } from '../../components/alert/alert';
import { Button } from '../../components/button/button';
import { Icon } from '../../components/icon/icon';
import { Spinner } from '../../components/spinner/spinner';
import { parseApiError } from '../../core/api/api-error';
import { TeamsApi } from '../../core/api/teams-api';
import { AuthService } from '../../core/auth/auth.service';
import { FlashMessages } from '../../core/feedback/flash-messages';
import { Team } from '../../core/models/team.models';

@Component({
  selector: 'app-teams',
  imports: [RouterLink, Alert, Button, Icon, Spinner],
  templateUrl: './teams.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Teams implements OnInit {
  private readonly teamsApi = inject(TeamsApi);
  private readonly auth = inject(AuthService);

  protected readonly teams = signal<Team[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  /** Mensagem deixada pela tela anterior (ex.: "Você saiu da equipe."). */
  protected readonly notice = signal(inject(FlashMessages).consume());

  ngOnInit(): void {
    this.load();
  }

  /** Regra de permissão: é master se team.masterId === me.id. */
  protected isMaster(team: Team): boolean {
    return team.masterId === this.auth.user()?.id;
  }

  protected async load(): Promise<void> {
    this.loading.set(true);
    this.error.set(null);
    try {
      const teams = await firstValueFrom(this.teamsApi.mine());
      this.teams.set([...teams].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')));
    } catch (err) {
      this.error.set(parseApiError(err).message);
    } finally {
      this.loading.set(false);
    }
  }
}
