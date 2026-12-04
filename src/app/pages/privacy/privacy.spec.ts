import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Privacy } from './privacy';

describe('Privacy', () => {
  it('lists the collected data, where it is stored and the deletion contact', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Privacy);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const text = el.textContent ?? '';

    expect(el.querySelector('h1')?.textContent).toContain('Política de Privacidade');
    for (const expected of [
      'foto de perfil',
      'hash',
      'Render',
      'Neon',
      'Brevo',
      'não são vendidos',
    ]) {
      expect(text).toContain(expected);
    }
    const contact = el.querySelector<HTMLAnchorElement>('a[href^="mailto:"]')!;
    expect(contact.textContent?.trim()).toBe('deividbeise@gmail.com');
    expect(contact.getAttribute('href')).toContain('mailto:deividbeise@gmail.com');
  });
});
