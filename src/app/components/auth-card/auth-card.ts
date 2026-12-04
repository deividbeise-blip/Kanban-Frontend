import { booleanAttribute, ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Card branco do formulário nas telas de autenticação (tema claro).
 * Com `highlight`, ganha uma faixa azul no topo (usado no 2FA, para indicar a etapa extra).
 */
@Component({
  selector: 'app-auth-card',
  template: `<ng-content />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'block w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-ink ' +
      'shadow-[0_24px_60px_-24px_rgb(15_23_42/0.35)] sm:p-10',
    '[class.border-t-4]': 'highlight()',
    '[class.border-t-brand]': 'highlight()',
  },
})
export class AuthCard {
  readonly highlight = input(false, { transform: booleanAttribute });
}
