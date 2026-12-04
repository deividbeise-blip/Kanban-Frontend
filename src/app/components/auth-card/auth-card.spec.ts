import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthCard } from './auth-card';

@Component({
  imports: [AuthCard],
  template: `<app-auth-card [highlight]="highlight()">conteúdo</app-auth-card>`,
})
class Host {
  readonly highlight = signal(false);
}

describe('AuthCard', () => {
  it('projects its content and adds the blue top border when highlighted', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const card = fixture.nativeElement.querySelector('app-auth-card') as HTMLElement;
    expect(card.textContent).toContain('conteúdo');
    expect(card.classList).not.toContain('border-t-brand');

    fixture.componentInstance.highlight.set(true);
    await fixture.whenStable();
    expect(card.classList).toContain('border-t-brand');
  });
});
