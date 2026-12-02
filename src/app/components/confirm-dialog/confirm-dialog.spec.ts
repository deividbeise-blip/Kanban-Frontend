import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

@Component({
  imports: [ConfirmDialog],
  template: `
    <main id="main-content" tabindex="-1">
      @if (showOpener()) {
        <button id="opener" type="button" (click)="open.set(true)">Remover</button>
      }
    </main>
    <app-confirm-dialog title="Remover?" [open]="open()" (cancelled)="open.set(false)" />
  `,
})
class Host {
  readonly open = signal(false);
  readonly showOpener = signal(true);
}

describe('ConfirmDialog', () => {
  async function openDialog() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const opener = fixture.nativeElement.querySelector('#opener') as HTMLButtonElement;
    opener.focus();
    opener.click();
    await fixture.whenStable();
    return { fixture, opener };
  }

  afterEach(() => (document.body.innerHTML = ''));

  it('links the title and message for screen readers', async () => {
    const { fixture } = await openDialog();
    const dialog = fixture.nativeElement.querySelector('dialog') as HTMLDialogElement;
    const titleId = dialog.getAttribute('aria-labelledby')!;
    expect(document.getElementById(titleId)?.textContent).toContain('Remover?');
  });

  it('returns focus to the button that opened it', async () => {
    const { fixture, opener } = await openDialog();
    (document.activeElement as HTMLElement | null)?.blur();

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));

    expect(document.activeElement).toBe(opener);
  });

  it('falls back to the main content when the opener is gone', async () => {
    const { fixture } = await openDialog();
    fixture.componentInstance.showOpener.set(false);
    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    await new Promise((r) => setTimeout(r));

    expect(document.activeElement?.id).toBe('main-content');
  });
});
