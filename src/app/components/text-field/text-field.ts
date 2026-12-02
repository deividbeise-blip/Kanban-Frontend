import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  input,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { FieldBase } from '../form-field/field-base';

/**
 * Campo de texto com label, dica e erro. Uso com Reactive Forms:
 * <app-text-field label="E-mail" type="email" formControlName="email" [error]="emailError()" />
 * Com `multiline`, vira um <textarea>.
 */
@Component({
  selector: 'app-text-field',
  templateUrl: './text-field.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    // Registra este componente como "value accessor" para formControlName/formControl
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TextField), multi: true },
  ],
  host: { class: 'block' },
})
export class TextField extends FieldBase {
  readonly type = input<'text' | 'email' | 'search' | 'tel' | 'url'>('text');
  readonly inputmode = input<string>();
  readonly multiline = input(false, { transform: booleanAttribute });
  readonly rows = input(4);
}
