import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { FlashKind, FlashMessages } from '../feedback/flash-messages';

export const LOST_ACCESS_MESSAGE = 'Você não faz mais parte desta equipe.';

/**
 * Saídas de uma tela de equipe: volta para /teams com uma mensagem.
 * Usado quando o usuário sai/exclui a equipe ou perde o acesso (foi removido -> 403).
 */
@Injectable({ providedIn: 'root' })
export class TeamAccess {
  private readonly router = inject(Router);
  private readonly flash = inject(FlashMessages);

  /** 403 numa leitura da equipe = o usuário não é mais membro. */
  isForbidden(error: unknown): boolean {
    return error instanceof HttpErrorResponse && error.status === 403;
  }

  backToTeams(kind: FlashKind, text: string): Promise<boolean> {
    this.flash.show(kind, text);
    return this.router.navigate(['/teams']);
  }

  lostAccess(): Promise<boolean> {
    return this.backToTeams('info', LOST_ACCESS_MESSAGE);
  }
}
