import { computed, Directive, input, signal } from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';

/** Visual do campo: claro nas telas de autenticação, azul-marinho dentro do painel do app. */
export type FieldAppearance = 'auth' | 'app';

let nextId = 0;

const INPUT_BASE =
  'block w-full rounded-xl px-4 py-3 text-base transition outline-none ' +
  'disabled:cursor-not-allowed disabled:opacity-60 border-2';

/** Cores de label, dica e erro: claras no painel escuro do app, escuras no card branco. */
const TEXT_COLORS: Record<
  FieldAppearance,
  { label: string; hint: string; error: string; invalid: string }
> = {
  auth: {
    label: 'text-ink',
    hint: 'text-ink-muted',
    error: 'text-rose-700 auth-dark:text-rose-300',
    invalid: '!border-rose-600',
  },
  app: {
    label: 'text-white',
    hint: 'text-white/70',
    error: 'text-red-300',
    invalid: '!border-red-400',
  },
};

const APPEARANCES: Record<FieldAppearance, string> = {
  auth:
    'bg-auth-field text-ink placeholder:text-placeholder border-line focus:border-brand ' +
    'focus:ring-4 focus:ring-brand/15',
  app: 'bg-panel-field text-white placeholder:text-white/40 border-frame/30 focus:border-frame',
};

/**
 * Base dos campos de formulário (texto e senha).
 *
 * Implementa ControlValueAccessor: é a "ponte" que permite usar o componente com
 * Reactive Forms (`formControlName`), como se fosse um <input> nativo.
 * O Angular chama writeValue() quando o form muda o valor, e nós chamamos onChange()
 * quando o usuário digita. Parecido com um adapter em Java.
 *
 * O erro chega pronto como texto (input `error`) — quem decide quando mostrar é a página.
 */
@Directive()
export abstract class FieldBase implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
  readonly placeholder = input('');
  readonly autocomplete = input<string>();
  readonly maxlength = input<number>();
  readonly appearance = input<FieldAppearance>('auth');

  /** id único para ligar <label for> ao input e aria-describedby às mensagens. */
  protected readonly id = `field-${++nextId}`;
  protected readonly hintId = `${this.id}-hint`;
  protected readonly errorId = `${this.id}-error`;

  protected readonly value = signal('');
  protected readonly disabled = signal(false);

  protected readonly describedBy = computed(() => {
    const ids = [this.hint() ? this.hintId : null, this.error() ? this.errorId : null];
    return ids.filter(Boolean).join(' ') || null;
  });

  protected readonly colors = computed(() => TEXT_COLORS[this.appearance()]);

  protected readonly inputClasses = computed(
    () =>
      `${INPUT_BASE} ${APPEARANCES[this.appearance()]} ${this.error() ? this.colors().invalid : ''}`,
  );

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }

  protected handleInput(event: Event): void {
    const value = (event.target as HTMLInputElement | HTMLTextAreaElement).value;
    this.value.set(value);
    this.onChange(value);
  }

  protected handleBlur(): void {
    this.onTouched();
  }
}
