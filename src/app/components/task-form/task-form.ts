import {
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { applyServerErrors, errorMessage, focusFirstInvalid } from '../../core/forms/form-errors';
import { Task } from '../../core/models/task.models';
import { TeamMember } from '../../core/models/team.models';
import { Button } from '../button/button';
import { TextField } from '../text-field/text-field';

export interface TaskFormValue {
  title: string;
  description: string | null;
  userId: number;
}

/**
 * Formulário de task (criar e editar): título, descrição e responsável.
 * Não chama a API: emite `save` com os dados e a página decide o que fazer.
 */
@Component({
  selector: 'app-task-form',
  imports: [ReactiveFormsModule, Button, TextField],
  templateUrl: './task-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TaskForm {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly members = input.required<TeamMember[]>();
  /** Task para editar; vazio = criar. */
  readonly task = input<Task | null>(null);
  readonly submitLabel = input('Salvar');
  readonly loading = input(false);
  /** Erros por campo vindos do backend (400). */
  readonly fieldErrors = input<Record<string, string>>({});

  readonly save = output<TaskFormValue>();
  readonly cancel = output<void>();

  protected readonly form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.maxLength(100)]],
    description: [''],
    userId: new FormControl<number | null>(null, Validators.required),
  });

  protected readonly submitted = signal(false);
  protected readonly selectId = 'task-form-user';

  constructor() {
    // Ao receber a task (modo edição), preenche o formulário.
    effect(() => {
      const task = this.task();
      if (task) {
        // Sem responsável, ou responsável que saiu da equipe: o select começa vazio
        // e o master precisa escolher um novo membro.
        const stillMember = this.members().some((m) => m.userId === task.userId);
        this.form.reset({
          title: task.title,
          description: task.description ?? '',
          userId: stillMember ? task.userId : null,
        });
        if (!stillMember) {
          this.form.controls.userId.markAsTouched();
        }
      }
    });
    // Ao receber erros do backend, mostra cada um embaixo do seu campo.
    effect(() => {
      if (applyServerErrors(this.form, this.fieldErrors())) {
        focusFirstInvalid(this.host.nativeElement);
      }
    });
  }

  protected errorFor(field: 'title' | 'description' | 'userId'): string | null {
    const control = this.form.controls[field];
    return control.touched || this.submitted()
      ? errorMessage(control, {
          required: field === 'userId' ? 'Escolha um responsável entre os membros da equipe.' : '',
        })
      : null;
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid) {
      focusFirstInvalid(this.host.nativeElement);
      return;
    }
    const { title, description, userId } = this.form.getRawValue();
    this.save.emit({
      title: title.trim(),
      description: description.trim() || null,
      userId: userId!,
    });
  }
}
