import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AlertKind = 'error' | 'success' | 'info';

const KINDS: Record<AlertKind, string> = {
  error: 'border-red-400/70 bg-red-950/60 text-red-100',
  success: 'border-emerald-400/70 bg-emerald-950/60 text-emerald-100',
  info: 'border-accent/70 bg-sky-950/60 text-sky-100',
};

/**
 * Mensagem de feedback (erro do backend, sucesso, aviso).
 * Erros usam role="alert" (lidos na hora); os demais, role="status" (lidos sem interromper).
 */
@Component({
  selector: 'app-alert',
  template: `<ng-content />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'block rounded-xl border px-4 py-3 text-sm ' + kinds[kind()]",
    '[attr.role]': "kind() === 'error' ? 'alert' : 'status'",
  },
})
export class Alert {
  readonly kind = input<AlertKind>('error');
  protected readonly kinds = KINDS;
}
