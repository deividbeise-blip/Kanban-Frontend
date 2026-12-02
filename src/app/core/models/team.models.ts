export interface Team {
  id: number;
  name: string;
  /** id do usuário master. O usuário logado é master se team.masterId === me.id. */
  masterId: number;
}

/** Usado para criar e para renomear (PUT /teams/{id}). */
export interface CreateTeamRequest {
  name: string;
}

export interface TeamMember {
  id: number;
  userId: number;
  teamId: number;
  joinedAt: string;
  userName: string;
  userEmail: string;
}
