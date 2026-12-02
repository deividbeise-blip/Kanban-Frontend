import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Painel azul-marinho arredondado com moldura azul, usado nos formulários do app. */
@Component({
  selector: 'app-panel',
  template: `<ng-content />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'block w-full rounded-3xl border-2 border-frame bg-panel p-6 ' +
      'shadow-[0_0_32px_rgb(61_123_255/0.25)] sm:p-8',
  },
})
export class AppPanel {}
