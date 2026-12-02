import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Button } from '../button/button';

/**
 * Diálogo de confirmação usando o <dialog> nativo do navegador.
 * showModal() já cuida de: prender o foco dentro do diálogo, fechar com Esc e
 * bloquear o resto da página — acessibilidade sem biblioteca.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [Button],
  templateUrl: './confirm-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  readonly open = input(false, { transform: booleanAttribute });
  readonly title = input.required<string>();
  readonly message = input<string>('');
  readonly confirmLabel = input('Confirmar');
  readonly loading = input(false, { transform: booleanAttribute });

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    // Sincroniza o input `open` com o estado do <dialog> nativo.
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        dialog.showModal?.();
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
  }

  /** Esc dispara o evento "cancel" do <dialog>: tratamos como "Cancelar". */
  protected onCancel(event: Event): void {
    event.preventDefault();
    if (!this.loading()) {
      this.cancelled.emit();
    }
  }
}
