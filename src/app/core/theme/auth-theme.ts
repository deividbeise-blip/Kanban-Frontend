import { Injectable, signal } from '@angular/core';

export type ColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'kanban.authTheme';

/**
 * Tema (claro/escuro) das telas de autenticação, escolhido pelo botão sol/lua.
 * A escolha fica no localStorage para continuar valendo depois de recarregar a página.
 * O localStorage pode lançar exceção (modo privado, cookies bloqueados): por isso o try/catch;
 * nesse caso o tema só vale até o F5.
 */
@Injectable({ providedIn: 'root' })
export class AuthTheme {
  private readonly _scheme = signal<ColorScheme>(readSaved());

  /** Tema atual (signal somente leitura). */
  readonly scheme = this._scheme.asReadonly();

  toggle(): void {
    const next: ColorScheme = this._scheme() === 'light' ? 'dark' : 'light';
    this._scheme.set(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Sem storage: o tema vale só até recarregar.
    }
  }
}

/** Começa no claro (o visual padrão), a não ser que o usuário já tenha escolhido o escuro. */
function readSaved(): ColorScheme {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
