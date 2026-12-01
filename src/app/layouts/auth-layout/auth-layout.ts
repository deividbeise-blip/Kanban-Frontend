import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { AuroraBackground } from '../../components/aurora-background/aurora-background';

/** Moldura das telas de autenticação: fundo animado + conteúdo centralizado + rodapé. */
@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, AuroraBackground],
  templateUrl: './auth-layout.html',
  styleUrl: './auth-layout.css',
})
export class AuthLayout {
  readonly year = new Date().getFullYear();
}
