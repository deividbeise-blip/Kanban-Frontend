import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Card de vidro roxo translúcido das telas de autenticação.
 * Moldura rosa neon por padrão; com `highlight` a moldura fica azul (usado no 2FA).
 */
@Component({
  selector: 'app-glass-card',
  template: `<ng-content />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'block w-full max-w-md rounded-[2rem] border-2 bg-glass-purple/25 p-6 backdrop-blur-xl sm:p-10',
    '[class.border-neon-pink]': '!highlight()',
    '[class.shadow-[0_0_40px_rgb(239_116_248/0.35)]]': '!highlight()',
    '[class.border-accent]': 'highlight()',
    '[class.shadow-[0_0_40px_rgb(13_153_255/0.45)]]': 'highlight()',
  },
})
export class GlassCard {
  readonly highlight = input(false, { transform: booleanAttribute });
}
