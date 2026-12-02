import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Icon } from '../../components/icon/icon';
import { Logo } from '../../components/logo/logo';

/**
 * Moldura das telas do app (equipes, board...): cabeçalho com logo, sino e "Sair".
 * As páginas filhas aparecem no <router-outlet>.
 */
@Component({
  selector: 'app-app-layout',
  imports: [RouterOutlet, RouterLink, Icon, Logo],
  templateUrl: './app-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppLayout {
  private readonly router = inject(Router);

  protected logout(): void {
    this.router.navigateByUrl('/login');
  }
}
