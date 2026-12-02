import { DOCUMENT } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Button, ButtonVariant } from '../button/button';

let nextId = 0;

/**
 * Diálogo de confirmação usando o <dialog> nativo do navegador.
 * showModal() já cuida de: prender o foco dentro do diálogo, fechar com Esc e
 * bloquear o resto da página — acessibilidade sem biblioteca.
 * Ao fechar, o foco volta para o botão que abriu o diálogo (ou para o conteúdo
 * principal, se esse botão não existe mais — ex.: a linha do membro removido).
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
  readonly confirmVariant = input<ButtonVariant>('danger');

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly titleId = `confirm-dialog-${++nextId}-title`;
  protected readonly messageId = `confirm-dialog-${nextId}-message`;

  private readonly document = inject(DOCUMENT);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  /** Elemento que tinha o foco quando o diálogo abriu. */
  private opener: HTMLElement | null = null;
  private shown = false;

  constructor() {
    // Sincroniza o input `open` com o estado do <dialog> nativo.
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !this.shown) {
        this.opener = this.document.activeElement as HTMLElement | null;
        dialog.showModal?.();
        this.shown = true;
      } else if (!this.open() && this.shown) {
        dialog.close?.();
        this.shown = false;
        this.restoreFocus();
      }
    });
  }

  private restoreFocus(): void {
    const opener = this.opener;
    this.opener = null;
    // setTimeout: espera a tela atualizar depois da ação confirmada.
    setTimeout(() => {
      const target = opener?.isConnected ? opener : this.document.getElementById('main-content');
      target?.focus();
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
