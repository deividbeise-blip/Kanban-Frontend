import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Button } from '../../components/button/button';
import { TextField } from '../../components/text-field/text-field';

/**
 * Zona de perigo: excluir a equipe.
 * O botão só habilita depois de digitar o nome EXATO da equipe — a própria digitação
 * é a confirmação, por isso não abrimos outro diálogo.
 */
@Component({
  selector: 'app-danger-zone',
  imports: [ReactiveFormsModule, Button, TextField],
  templateUrl: './danger-zone.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DangerZone {
  readonly teamName = input.required<string>();
  readonly deleting = input(false);

  readonly deleteTeam = output<void>();

  protected readonly confirmation = new FormControl('', { nonNullable: true });
  private readonly typed = toSignal(this.confirmation.valueChanges, { initialValue: '' });

  /** Comparação exata (maiúsculas, acentos e espaços contam). */
  protected readonly canDelete = computed(() => this.typed() === this.teamName());

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.canDelete() && !this.deleting()) {
      this.deleteTeam.emit();
    }
  }
}
