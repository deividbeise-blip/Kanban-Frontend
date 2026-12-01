import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Converte o primeiro erro de um controle do Reactive Forms em texto para o usuário.
 * `custom` permite trocar a mensagem de um erro específico (ex.: pattern do código 2FA).
 */
export function errorMessage(
  control: AbstractControl | null,
  custom: Partial<Record<string, string>> = {},
): string | null {
  const errors = control?.errors;
  if (!errors) {
    return null;
  }
  const [key, value] = Object.entries(errors)[0];
  if (custom[key]) {
    return custom[key];
  }
  switch (key) {
    case 'required':
      return 'Campo obrigatório.';
    case 'email':
      return 'Informe um e-mail válido.';
    case 'minlength':
      return `Use no mínimo ${value.requiredLength} caracteres.`;
    case 'maxlength':
      return `Use no máximo ${value.requiredLength} caracteres.`;
    case 'passwordMismatch':
      return 'As senhas não conferem.';
    case 'server':
      // Mensagem que veio do backend (ver applyServerErrors)
      return String(value);
    default:
      return 'Valor inválido.';
  }
}

/**
 * Coloca os erros por campo do backend (`errors: { campo: mensagem }`) nos controles
 * do formulário, para aparecerem embaixo de cada campo.
 * Devolve true se pelo menos um campo foi marcado.
 */
export function applyServerErrors(form: FormGroup, fieldErrors: Record<string, string>): boolean {
  let applied = false;
  for (const [field, message] of Object.entries(fieldErrors)) {
    const control = form.get(field);
    if (control) {
      control.setErrors({ ...control.errors, server: message });
      control.markAsTouched();
      applied = true;
    }
  }
  return applied;
}

/** Validador de grupo: os dois campos precisam ter o mesmo valor (senha e confirmação). */
export function matchFields(field: string, confirmField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const confirm = group.get(confirmField);
    if (!confirm || !confirm.value) {
      return null;
    }
    const mismatch = group.get(field)?.value !== confirm.value;
    // O erro fica no campo de confirmação, para aparecer embaixo dele.
    const { passwordMismatch: _, ...others } = confirm.errors ?? {};
    confirm.setErrors(
      mismatch ? { ...others, passwordMismatch: true } : Object.keys(others).length ? others : null,
    );
    return null;
  };
}

/** Depois de um submit inválido, leva o foco ao primeiro campo com erro. */
export function focusFirstInvalid(host: HTMLElement): void {
  // setTimeout: espera o Angular desenhar os erros (aria-invalid) na tela.
  setTimeout(() => host.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
