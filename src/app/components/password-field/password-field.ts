import { ChangeDetectionStrategy, Component, forwardRef, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { FieldBase } from '../form-field/field-base';
import { Icon } from '../icon/icon';

/** Campo de senha com botão "Ver senha" (alterna entre type="password" e type="text"). */
@Component({
  selector: 'app-password-field',
  imports: [Icon],
  templateUrl: './password-field.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => PasswordField), multi: true },
  ],
  host: { class: 'block' },
})
export class PasswordField extends FieldBase {
  protected readonly visible = signal(false);

  protected toggleVisible(): void {
    this.visible.update((v) => !v);
  }
}
