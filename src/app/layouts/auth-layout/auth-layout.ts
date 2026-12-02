import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuroraBackground } from '../../components/aurora-background/aurora-background';

/**
 * Moldura das telas de autenticação: fundo animado + conteúdo centralizado + rodapé.
 * As páginas filhas (login, cadastro...) aparecem no <router-outlet>.
 */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, AuroraBackground],
  templateUrl: './auth-layout.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthLayout {
  readonly year = new Date().getFullYear();
}
