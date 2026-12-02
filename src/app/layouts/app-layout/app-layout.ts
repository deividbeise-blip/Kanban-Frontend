import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Icon } from '../../components/icon/icon';
import { Logo } from '../../components/logo/logo';
import { NotificationBell } from '../../components/notification-bell/notification-bell';
import { AuthService } from '../../core/auth/auth.service';

/**
 * Moldura das telas do app (equipes, board...): cabeçalho com logo, sino e "Sair".
 * As páginas filhas aparecem no <router-outlet>.
 */
@Component({
  selector: 'app-app-layout',
  imports: [RouterOutlet, RouterLink, Icon, Logo, NotificationBell],
  templateUrl: './app-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppLayout {
  private readonly auth = inject(AuthService);

  /** Descarta os tokens e volta para o login. */
  protected logout(): void {
    this.auth.logout();
  }
}
