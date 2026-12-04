import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AuthShowcase } from '../../components/auth-showcase/auth-showcase';
import { ThemeToggle } from '../../components/theme-toggle/theme-toggle';
import { AuthTheme } from '../../core/theme/auth-theme';

/**
 * Moldura das telas de autenticação: apresentação do produto + formulário + rodapé.
 * As páginas filhas (login, cadastro...) aparecem no <router-outlet>.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, RouterLink, AuthShowcase, ThemeToggle],
  templateUrl: './auth-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {
  protected readonly theme = inject(AuthTheme);
  readonly year = new Date().getFullYear();

  private readonly router = inject(Router);
  /** Current URL, updated after every navigation. */
  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** The discreet "Privacy" footer link is shown only on the login and register screens. */
  protected readonly showPrivacyLink = computed(() =>
    /^\/(login|register)(?:[?#]|$)/.test(this.url()),
  );
}
