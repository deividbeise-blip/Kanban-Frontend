import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Fundo animado das telas de autenticação (login, cadastro, 2FA, senha).
 * Só decoração: aria-hidden faz leitores de tela ignorarem.
 * Uso: <app-aurora-background /> dentro de um container com position: relative.
 */
@Component({
  selector: 'app-aurora-background',
  templateUrl: './aurora-background.html',
  styleUrl: './aurora-background.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true' },
})
export class AuroraBackground {}
