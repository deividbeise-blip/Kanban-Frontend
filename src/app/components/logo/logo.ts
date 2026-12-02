import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Logo "Kanban": serif itálico em negrito. */
@Component({
  selector: 'app-logo',
  template: `<span class="font-logo font-bold italic tracking-tight" [class]="sizeClass[size()]"
    >Kanban</span
  >`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block text-white' },
})
export class Logo {
  readonly size = input<'md' | 'lg'>('lg');

  protected readonly sizeClass = {
    md: 'text-3xl',
    lg: 'text-5xl',
  };
}
