import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { CreateTeamRequest, Team, TeamMember } from '../models/team.models';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class TeamsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  /** Quem cria vira master e membro. */
  create(body: CreateTeamRequest): Observable<Team> {
    return this.http.post<Team>(`${this.base}/teams`, body);
  }

  /** Equipes em que o usuário logado é membro. */
  mine(): Observable<Team[]> {
    return this.http.get<Team[]>(`${this.base}/teams/mine`);
  }

  /**
   * Busca uma equipe pelo id entre as minhas equipes. O contrato não tem GET /teams/{id},
   * então filtramos /teams/mine. Retorna undefined se o usuário não for membro.
   */
  findMine(teamId: number): Observable<Team | undefined> {
    return this.mine().pipe(map((teams) => teams.find((team) => team.id === teamId)));
  }

  /** Só membros da equipe podem ver (senão 403). */
  members(teamId: number): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.base}/team-members/team/${teamId}`);
  }

  /** Renomeia a equipe (só o master). */
  rename(teamId: number, name: string): Observable<Team> {
    return this.http.put<Team>(`${this.base}/teams/${teamId}`, { name });
  }

  /** Exclui a equipe (só o master). */
  delete(teamId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/teams/${teamId}`);
  }

  /** Passa o papel de master para outro membro (só o master). */
  transferMaster(teamId: number, userId: number): Observable<Team> {
    return this.http.post<Team>(`${this.base}/teams/${teamId}/transfer-master`, { userId });
  }

  /** Remove um membro da equipe (só o master). */
  removeMember(teamId: number, userId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/teams/${teamId}/members/${userId}`);
  }

  /** O usuário logado sai da equipe. O master recebe 409: precisa transferir o papel antes. */
  leave(teamId: number): Observable<void> {
    return this.http.post<void>(`${this.base}/teams/${teamId}/leave`, null);
  }
}
