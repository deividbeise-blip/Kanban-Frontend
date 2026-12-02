import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { FlashMessages } from '../../core/feedback/flash-messages';
import { settle } from '../../../testing/settle';
import { Teams } from './teams';

describe('Teams', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: signal({ id: 1, name: 'Ana' }) } },
      ],
    });
  });

  it('lists teams with the Master badge only where the user is master', async () => {
    const fixture = TestBed.createComponent(Teams);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/teams/mine')
      .flush([
        { id: 10, name: 'Beta', masterId: 2 },
        { id: 11, name: 'Alfa', masterId: 1 },
      ]);
    await settle(fixture);

    const items = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('li'));
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Alfa');
    expect(items[0].textContent).toContain('Master');
    expect(items[1].textContent).toContain('Beta');
    expect(items[1].textContent).not.toContain('Master');
  });

  it('shows the empty state when the user has no teams', async () => {
    const fixture = TestBed.createComponent(Teams);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/teams/mine').flush([]);
    await settle(fixture);

    expect(fixture.nativeElement.textContent).toContain('aguarde um convite');
  });

  it('shows the message left by the previous screen only once', async () => {
    TestBed.inject(FlashMessages).show('success', 'Você saiu da equipe "Time Azul".');
    const fixture = TestBed.createComponent(Teams);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne('/api/teams/mine').flush([]);
    await settle(fixture);

    expect(fixture.nativeElement.querySelector('[role="status"]')?.textContent).toContain(
      'Você saiu da equipe',
    );
    expect(TestBed.inject(FlashMessages).consume()).toBeNull();
  });
});
