import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Logo } from '../logo/logo';

/**
 * Apresentação do produto nas telas de autenticação: logo, frase curta e uma prévia
 * (decorativa) de um board. No celular fica só a logo e a frase, em cima do formulário.
 */
@Component({
  selector: 'app-auth-showcase',
  imports: [Logo],
  templateUrl: './auth-showcase.html',
  styleUrl: './auth-showcase.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthShowcase {
  /** Colunas da prévia. A primeira linha da 2ª e 3ª coluna fica vazia: é onde o card em movimento "pousa". */
  protected readonly columns = [
    { title: 'To do', cards: ['w-4/5', 'w-3/5'], tag: 'bg-sun' },
    { title: 'Doing', cards: ['w-2/3'], tag: 'bg-brand' },
    { title: 'Done', cards: ['w-3/4'], tag: 'bg-mint' },
  ];
}
