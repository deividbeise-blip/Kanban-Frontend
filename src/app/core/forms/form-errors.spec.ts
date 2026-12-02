import { FormControl, FormGroup, Validators } from '@angular/forms';
import { applyServerErrors, errorMessage, matchFields } from './form-errors';

describe('form errors', () => {
  it('translates validator errors to portuguese messages', () => {
    const control = new FormControl('abc', [Validators.minLength(8)]);
    expect(errorMessage(control)).toBe('Use no mínimo 8 caracteres.');
    expect(errorMessage(new FormControl('', Validators.required))).toBe('Campo obrigatório.');
    expect(errorMessage(new FormControl('ok'))).toBeNull();
  });

  it('puts backend field errors on the matching controls', () => {
    const form = new FormGroup({ email: new FormControl('a@a.com') });
    applyServerErrors(form, { email: 'E-mail já cadastrado.', unknown: 'x' });
    expect(errorMessage(form.controls.email)).toBe('E-mail já cadastrado.');
  });

  it('flags the confirmation field when passwords differ', () => {
    const form = new FormGroup(
      { password: new FormControl('12345678'), confirm: new FormControl('87654321') },
      { validators: matchFields('password', 'confirm') },
    );
    expect(errorMessage(form.controls.confirm)).toBe('As senhas não conferem.');

    form.controls.confirm.setValue('12345678');
    expect(form.controls.confirm.errors).toBeNull();
  });
});
