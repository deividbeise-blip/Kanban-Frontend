import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  | 'plus'
  | 'bell'
  | 'logout'
  | 'switch'
  | 'eye'
  | 'eye-off'
  | 'close'
  | 'edit'
  | 'trash'
  | 'check'
  | 'settings'
  | 'sun'
  | 'moon';

/**
 * Ícones SVG em linha (sem biblioteca externa). Herdam a cor do texto (currentColor).
 * São decorativos: o texto acessível fica no botão/link que usa o ícone.
 */
@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    class: 'inline-flex shrink-0',
  },
})
export class Icon {
  readonly name = input.required<IconName>();
  /** Tamanho em pixels (largura = altura). */
  readonly size = input(20);
}
