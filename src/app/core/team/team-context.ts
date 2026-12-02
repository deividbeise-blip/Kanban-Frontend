import { HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, forkJoin } from 'rxjs';
import { TeamsApi } from '../api/teams-api';
import { Team, TeamMember } from '../models/team.models';
import { User } from '../models/user.models';

export interface TeamContext {
  team: Team;
  members: TeamMember[];
}

/**
 * Carrega a equipe e seus membros em paralelo (forkJoin = espera as duas requisições).
 * Retorna null se o usuário não for membro (equipe fora de /teams/mine ou 403 nos membros).
 * Outros erros (rede, 500) são relançados para a tela mostrar.
 */
export async function loadTeamContext(
  teamsApi: TeamsApi,
  teamId: number,
): Promise<TeamContext | null> {
  try {
    const { team, members } = await firstValueFrom(
      forkJoin({ team: teamsApi.findMine(teamId), members: teamsApi.members(teamId) }),
    );
    return team ? { team, members } : null;
  } catch (error) {
    if (error instanceof HttpErrorResponse && (error.status === 403 || error.status === 404)) {
      return null;
    }
    throw error;
  }
}

/** Regra de permissão do front: master se team.masterId === me.id (o backend confirma). */
export function isTeamMaster(team: Team | null | undefined, user: User | null): boolean {
  return !!team && !!user && team.masterId === user.id;
}
