import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AuthTheme } from '../../core/theme/auth-theme';
import { Icon } from '../icon/icon';

/**
 * Botão de tema das telas de autenticação.
 * No claro mostra a lua (vai para o escuro); no escuro mostra o sol (vai para o claro).
 */
@Component({
  selector: 'app-theme-toggle',
  imports: [Icon],
  template: `
    <button
      type="button"
      class="inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-line bg-surface text-ink shadow-md transition hover:scale-105 hover:shadow-lg motion-reduce:hover:scale-100"
      [attr.aria-label]="label()"
      [attr.title]="label()"
      (click)="theme.toggle()"
    >
      <app-icon [name]="isDark() ? 'sun' : 'moon'" [size]="20" />
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeToggle {
  protected readonly theme = inject(AuthTheme);
  protected readonly isDark = computed(() => this.theme.scheme() === 'dark');
  protected readonly label = computed(() =>
    this.isDark() ? 'Mudar para o tema claro' : 'Mudar para o tema escuro',
  );
}
