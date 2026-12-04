import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuthShowcase } from '../../components/auth-showcase/auth-showcase';

/**
 * Moldura das telas de autenticação: apresentação do produto + formulário + rodapé.
 * As páginas filhas (login, cadastro...) aparecem no <router-outlet>.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, AuthShowcase],
  templateUrl: './auth-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {
  readonly year = new Date().getFullYear();
}
