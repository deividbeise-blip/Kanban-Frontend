import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { Spinner } from '../spinner/spinner';

/**
 * - text:   só o texto, com brilho neon no hover (ações principais das telas de autenticação)
 * - light:  fundo claro, igual aos campos das telas de autenticação
 * - field:  fundo azul-marinho, combina com os campos do painel do app
 * - danger: ações destrutivas (excluir)
 * - primary: azul sólido, ação principal das telas de autenticação (tema claro)
 */
export type ButtonVariant = 'text' | 'light' | 'field' | 'danger' | 'primary';

const BASE =
  'inline-flex items-center justify-center gap-2 font-semibold transition duration-200 ' +
  'cursor-pointer disabled:cursor-not-allowed disabled:opacity-60';

const VARIANTS: Record<ButtonVariant, string> = {
  text:
    'px-3 py-2 text-lg text-white rounded-lg hover:text-neon-cyan ' +
    'hover:[text-shadow:0_0_12px_var(--color-neon-cyan)] disabled:hover:text-white ' +
    'disabled:hover:[text-shadow:none]',
  light:
    'px-5 py-2.5 rounded-xl bg-field text-night hover:bg-white ' +
    'hover:shadow-[0_0_18px_rgb(239_116_248/0.6)]',
  field:
    'px-5 py-2.5 rounded-xl bg-panel-field text-white border border-frame/60 ' +
    'hover:border-frame hover:shadow-[0_0_16px_rgb(61_123_255/0.55)]',
  primary:
    'px-5 py-3 rounded-xl bg-brand text-white shadow-sm hover:bg-brand-strong ' +
    'hover:shadow-[0_8px_20px_-8px_rgb(37_99_235/0.7)]',
  danger:
    'px-5 py-2.5 rounded-xl bg-badge/90 text-white hover:bg-badge ' +
    'hover:shadow-[0_0_16px_rgb(255_51_0/0.55)]',
};

/**
 * Botão do design system. Usado como atributo para manter o elemento nativo
 * (e toda a acessibilidade de graça): <button appButton variant="light">Salvar</button>
 * Com `loading`, mostra um spinner, desabilita o botão e marca aria-busy.
 */
@Component({
  selector: 'button[appButton], a[appButton]',
  imports: [Spinner],
  template: `
    @if (loading()) {
      <app-spinner [size]="16" />
    }
    <ng-content />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.disabled]': "disabled() || loading() ? '' : null",
    '[attr.aria-busy]': "loading() ? 'true' : null",
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('light');
  readonly loading = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Ocupa a largura toda do container. */
  readonly block = input(false, { transform: booleanAttribute });

  protected readonly classes = computed(
    () => `${BASE} ${VARIANTS[this.variant()]} ${this.block() ? 'w-full' : ''}`,
  );
}
