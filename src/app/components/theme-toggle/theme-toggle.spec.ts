import { TestBed } from '@angular/core/testing';
import { AuthTheme } from '../../core/theme/auth-theme';
import { ThemeToggle } from './theme-toggle';

describe('ThemeToggle', () => {
  beforeEach(() => localStorage.removeItem('kanban.authTheme'));
  afterEach(() => localStorage.removeItem('kanban.authTheme'));

  async function render() {
    const fixture = TestBed.createComponent(ThemeToggle);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;
    return { fixture, button };
  }

  /** O sol é o único ícone com <circle>; a lua é só um <path>. */
  const iconOf = (button: HTMLButtonElement) =>
    button.querySelector('app-icon circle') ? 'sun' : 'moon';

  it('shows the moon in the light theme and the sun after switching to dark', async () => {
    const { fixture, button } = await render();
    expect(TestBed.inject(AuthTheme).scheme()).toBe('light');
    expect(iconOf(button)).toBe('moon');
    expect(button.getAttribute('aria-label')).toBe('Mudar para o tema escuro');

    button.click();
    await fixture.whenStable();
    expect(TestBed.inject(AuthTheme).scheme()).toBe('dark');
    expect(iconOf(button)).toBe('sun');
    expect(button.getAttribute('aria-label')).toBe('Mudar para o tema claro');

    button.click();
    await fixture.whenStable();
    expect(iconOf(button)).toBe('moon');
  });

  it('remembers the dark theme across reloads', async () => {
    const { button } = await render();
    button.click();
    expect(localStorage.getItem('kanban.authTheme')).toBe('dark');

    // Simula um F5: um novo serviço lê o valor salvo.
    TestBed.resetTestingModule();
    expect(TestBed.inject(AuthTheme).scheme()).toBe('dark');
  });

  it('falls back to the light theme when storage is unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    expect(TestBed.inject(AuthTheme).scheme()).toBe('light');
    vi.restoreAllMocks();
  });
});
