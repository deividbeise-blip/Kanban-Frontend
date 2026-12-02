import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { TeamInvitation } from '../models/invitation.models';
import { Team } from '../models/team.models';
import { API_BASE_URL } from './api-config';

@Injectable({ providedIn: 'root' })
export class InvitationsApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  /** Só o master. E-mail sem conta -> 404; já membro ou convite pendente -> 409. */
  invite(teamId: number, email: string): Observable<TeamInvitation> {
    return this.http.post<TeamInvitation>(`${this.base}/teams/${teamId}/invitations`, { email });
  }

  /** Convites pendentes da equipe (só o master). */
  pendingForTeam(teamId: number): Observable<TeamInvitation[]> {
    return this.http.get<TeamInvitation[]>(`${this.base}/teams/${teamId}/invitations`);
  }

  /** Cancela um convite pendente (só o master). O convite passa para CANCELED. */
  cancel(teamId: number, invitationId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/teams/${teamId}/invitations/${invitationId}`);
  }

  /** Convites pendentes do usuário logado. */
  mine(): Observable<TeamInvitation[]> {
    return this.http.get<TeamInvitation[]>(`${this.base}/invitations/mine`);
  }

  accept(invitationId: number): Observable<Team> {
    return this.http.post<Team>(`${this.base}/invitations/${invitationId}/accept`, null);
  }

  decline(invitationId: number): Observable<void> {
    return this.http.post<void>(`${this.base}/invitations/${invitationId}/decline`, null);
  }
}
