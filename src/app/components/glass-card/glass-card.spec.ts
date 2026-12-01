import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { GlassCard } from './glass-card';

@Component({
  imports: [GlassCard],
  template: `<app-glass-card [highlight]="highlight()">conteúdo</app-glass-card>`,
})
class Host {
  readonly highlight = signal(false);
}

describe('GlassCard', () => {
  it('uses a pink frame by default and a blue frame when highlighted', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const card = fixture.nativeElement.querySelector('app-glass-card') as HTMLElement;
    expect(card.classList).toContain('border-neon-pink');

    fixture.componentInstance.highlight.set(true);
    await fixture.whenStable();
    expect(card.classList).toContain('border-accent');
    expect(card.classList).not.toContain('border-neon-pink');
  });
});
