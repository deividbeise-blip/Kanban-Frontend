import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthShowcase } from '../../components/auth-showcase/auth-showcase';
import { ThemeToggle } from '../../components/theme-toggle/theme-toggle';
import { AuthTheme } from '../../core/theme/auth-theme';

/**
 * Moldura das telas de autenticação: apresentação do produto + formulário + rodapé.
 * As páginas filhas (login, cadastro...) aparecem no <router-outlet>.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, AuthShowcase, ThemeToggle],
  templateUrl: './auth-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {
  protected readonly theme = inject(AuthTheme);
  readonly year = new Date().getFullYear();
}
