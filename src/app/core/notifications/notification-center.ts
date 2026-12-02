import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  catchError,
  distinctUntilChanged,
  EMPTY,
  exhaustMap,
  firstValueFrom,
  forkJoin,
  fromEvent,
  map,
  startWith,
  Subscription,
  switchMap,
  tap,
  timer,
} from 'rxjs';
import { parseApiError } from '../api/api-error';
import { InvitationsApi } from '../api/invitations-api';
import { NotificationsApi } from '../api/notifications-api';
import { TeamInvitation } from '../models/invitation.models';
import { Notification } from '../models/notification.models';
import { Team } from '../models/team.models';

/** Intervalo do polling (o backend não tem WebSocket/SSE). */
export const NOTIFICATIONS_POLL_MS = 30_000;

/**
 * Estado do sino: notificações não lidas + convites pendentes.
 * Atualiza sozinho a cada 30 s enquanto a aba está visível (pausa quando oculta,
 * e busca na hora quando o usuário volta para a aba).
 */
@Injectable({ providedIn: 'root' })
export class NotificationCenter {
  private readonly notificationsApi = inject(NotificationsApi);
  private readonly invitationsApi = inject(InvitationsApi);
  private readonly document = inject(DOCUMENT);

  readonly notifications = signal<Notification[]>([]);
  readonly invitations = signal<TeamInvitation[]>([]);
  readonly loaded = signal(false);
  readonly error = signal<string | null>(null);

  /** Número do badge do sino. */
  readonly count = computed(() => this.notifications().length + this.invitations().length);

  private polling: Subscription | null = null;

  /** Começa o polling (chamado pelo sino ao aparecer na tela). */
  start(): void {
    if (this.polling) {
      return;
    }
    const visible$ = fromEvent(this.document, 'visibilitychange').pipe(
      startWith(null),
      map(() => this.document.visibilityState !== 'hidden'),
      distinctUntilChanged(),
    );
    this.polling = visible$
      .pipe(
        // Aba visível: busca agora e a cada 30 s. Aba oculta: para o timer (EMPTY).
        switchMap((visible) => (visible ? timer(0, NOTIFICATIONS_POLL_MS) : EMPTY)),
        // Se uma busca ainda não terminou, ignora o próximo "tique" em vez de empilhar.
        exhaustMap(() => this.fetch()),
      )
      .subscribe();
  }

  stop(): void {
    this.polling?.unsubscribe();
    this.polling = null;
  }

  /** Busca agora (ex.: ao abrir o popup). */
  refresh(): Promise<void> {
    return firstValueFrom(this.fetch(), { defaultValue: undefined });
  }

  /** Aceita o convite: o usuário vira membro da equipe (o master é notificado). */
  async accept(invitation: TeamInvitation): Promise<Team> {
    const team = await firstValueFrom(this.invitationsApi.accept(invitation.id));
    this.removeInvitation(invitation.id);
    return team;
  }

  async decline(invitation: TeamInvitation): Promise<void> {
    await firstValueFrom(this.invitationsApi.decline(invitation.id));
    this.removeInvitation(invitation.id);
  }

  async markAsRead(notification: Notification): Promise<void> {
    await firstValueFrom(this.notificationsApi.markAsRead(notification.id));
    this.notifications.update((list) => list.filter((n) => n.id !== notification.id));
  }

  private fetch() {
    return forkJoin({
      notifications: this.notificationsApi.list(false),
      invitations: this.invitationsApi.mine(),
    }).pipe(
      tap(({ notifications, invitations }) => {
        this.notifications.set(
          [...notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        );
        this.invitations.set(invitations.filter((inv) => inv.status === 'PENDING'));
        this.error.set(null);
        this.loaded.set(true);
      }),
      map(() => undefined),
      // Um erro não pode matar o polling: guarda a mensagem e tenta de novo no próximo tique.
      catchError((err: unknown) => {
        this.error.set(parseApiError(err).message);
        return EMPTY;
      }),
    );
  }

  private removeInvitation(id: number): void {
    this.invitations.update((list) => list.filter((inv) => inv.id !== id));
  }
}
