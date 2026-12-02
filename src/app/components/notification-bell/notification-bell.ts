import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { parseApiError } from '../../core/api/api-error';
import { TeamInvitation } from '../../core/models/invitation.models';
import { Notification } from '../../core/models/notification.models';
import { NotificationCenter } from '../../core/notifications/notification-center';
import { Icon } from '../icon/icon';
import { Spinner } from '../spinner/spinner';

/**
 * Sino do cabeçalho: badge com o total (notificações não lidas + convites pendentes)
 * e um popup com a lista. Convites têm Aceitar/Recusar; notificações, "Marcar como lida".
 */
@Component({
  selector: 'app-notification-bell',
  imports: [DatePipe, Icon, Spinner],
  templateUrl: './notification-bell.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown.escape)': 'close(true)',
  },
})
export class NotificationBell {
  protected readonly center = inject(NotificationCenter);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly toggleButton = viewChild.required<ElementRef<HTMLButtonElement>>('toggleButton');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');

  protected readonly open = signal(false);
  /** id do item com ação em andamento (para mostrar spinner e evitar duplo clique). */
  protected readonly busyKey = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected readonly buttonLabel = computed(() => {
    const count = this.center.count();
    return count === 0 ? 'Notificações' : `Notificações (${count} novas)`;
  });

  constructor() {
    // O sino vive no AppLayout: o polling roda enquanto o usuário está nas telas do app.
    this.center.start();
    inject(DestroyRef).onDestroy(() => this.center.stop());
  }

  protected toggle(): void {
    if (this.open()) {
      this.close(false);
      return;
    }
    this.open.set(true);
    this.actionError.set(null);
    this.center.refresh();
    // Leva o foco para o popup, para leitores de tela e teclado.
    setTimeout(() => this.panel()?.nativeElement.focus());
  }

  protected close(returnFocus: boolean): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    if (returnFocus) {
      this.toggleButton().nativeElement.focus();
    }
  }

  /** Clique fora do sino/popup fecha o popup. */
  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.nativeElement.contains(event.target as Node)) {
      this.close(false);
    }
  }

  protected async accept(invitation: TeamInvitation): Promise<void> {
    await this.run(`inv-${invitation.id}`, async () => {
      const team = await this.center.accept(invitation);
      this.close(false);
      await this.router.navigate(['/teams', team.id ?? invitation.teamId]);
    });
  }

  protected async decline(invitation: TeamInvitation): Promise<void> {
    await this.run(`inv-${invitation.id}`, () => this.center.decline(invitation));
  }

  protected async markAsRead(notification: Notification): Promise<void> {
    await this.run(`not-${notification.id}`, () => this.center.markAsRead(notification));
  }

  private async run(key: string, action: () => Promise<unknown>): Promise<void> {
    if (this.busyKey()) {
      return;
    }
    this.busyKey.set(key);
    this.actionError.set(null);
    try {
      await action();
    } catch (err) {
      this.actionError.set(parseApiError(err).message);
    } finally {
      this.busyKey.set(null);
    }
  }
}
