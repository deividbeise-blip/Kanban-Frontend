import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Indicador de carregamento. Com `label`, é anunciado por leitores de tela (role="status");
 * sem `label` (ex.: dentro de um botão que já tem aria-busy), é só decoração.
 */
@Component({
  selector: 'app-spinner',
  template: `
    <span
      class="block animate-spin rounded-full border-2 border-current border-r-transparent"
      [style.width.px]="size()"
      [style.height.px]="size()"
      aria-hidden="true"
    ></span>
    @if (label()) {
      <span class="sr-only">{{ label() }}</span>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'inline-flex items-center justify-center',
    '[attr.role]': "label() ? 'status' : null",
  },
})
export class Spinner {
  readonly size = input(20);
  readonly label = input<string>();
}
