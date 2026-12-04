import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type AlertKind = 'error' | 'success' | 'info';
/** dark: telas do app (fundo escuro). light: telas de autenticação (card branco). */
export type AlertTone = 'dark' | 'light';

const KINDS: Record<AlertTone, Record<AlertKind, string>> = {
  dark: {
    error: 'border-red-400/70 bg-red-950/60 text-red-100',
    success: 'border-emerald-400/70 bg-emerald-950/60 text-emerald-100',
    info: 'border-accent/70 bg-sky-950/60 text-sky-100',
  },
  light: {
    error:
      'border-rose-300 bg-rose-50 text-rose-800 ' +
      'auth-dark:border-rose-500/40 auth-dark:bg-rose-950/40 auth-dark:text-rose-200',
    success:
      'border-emerald-300 bg-emerald-50 text-emerald-800 ' +
      'auth-dark:border-emerald-500/40 auth-dark:bg-emerald-950/40 auth-dark:text-emerald-200',
    info:
      'border-blue-200 bg-blue-50 text-blue-800 ' +
      'auth-dark:border-blue-400/30 auth-dark:bg-blue-950/50 auth-dark:text-blue-200',
  },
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
    '[class]': "'block rounded-xl border px-4 py-3 text-sm ' + kinds[tone()][kind()]",
    '[attr.role]': "kind() === 'error' ? 'alert' : 'status'",
  },
})
export class Alert {
  readonly kind = input<AlertKind>('error');
  readonly tone = input<AlertTone>('dark');
  protected readonly kinds = KINDS;
}
