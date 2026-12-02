import { Injectable, signal } from '@angular/core';

export type FlashKind = 'success' | 'error' | 'info';

export interface FlashMessage {
  kind: FlashKind;
  text: string;
}

/**
 * Mensagem "flash": uma tela guarda a mensagem antes de navegar e a próxima tela a mostra
 * uma única vez (ex.: "Você saiu da equipe." ao voltar para /teams).
 */
@Injectable({ providedIn: 'root' })
export class FlashMessages {
  private readonly pending = signal<FlashMessage | null>(null);

  show(kind: FlashKind, text: string): void {
    this.pending.set({ kind, text });
  }

  /** Lê e apaga a mensagem pendente (para não aparecer de novo). */
  consume(): FlashMessage | null {
    const message = this.pending();
    this.pending.set(null);
    return message;
  }
}
