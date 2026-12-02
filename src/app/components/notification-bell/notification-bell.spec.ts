import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { settle } from '../../../testing/settle';
import { TeamInvitation } from '../../core/models/invitation.models';
import { NotificationCenter } from '../../core/notifications/notification-center';
import { NotificationBell } from './notification-bell';

const INVITATION = {
  id: 7,
  teamId: 4,
  teamName: 'Time Rosa',
  invitedByName: 'Ana',
  status: 'PENDING',
} as TeamInvitation;

describe('NotificationBell', () => {
  function setup() {
    const invitations = signal<TeamInvitation[]>([INVITATION]);
    const notifications = signal([
      { id: 1, message: 'Task movida', isRead: false, createdAt: '2026-01-01T10:00:00' },
    ]);
    const fake = {
      invitations,
      notifications,
      loaded: signal(true),
      error: signal(null),
      count: computed(() => invitations().length + notifications().length),
      start: vi.fn(),
      stop: vi.fn(),
      refresh: vi.fn(),
      accept: vi.fn().mockResolvedValue({ id: 4, name: 'Time Rosa', masterId: 9 }),
      decline: vi.fn(),
      markAsRead: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: NotificationCenter, useValue: fake }],
    });
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    return { fake, router };
  }

  it('shows the total in the badge and starts polling', async () => {
    const { fake } = setup();
    const fixture = TestBed.createComponent(NotificationBell);
    await fixture.whenStable();
    const button = (fixture.nativeElement as HTMLElement).querySelector('button')!;

    expect(fake.start).toHaveBeenCalled();
    expect(button.textContent).toContain('2');
    expect(button.getAttribute('aria-label')).toBe('Notificações (2 novas)');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('accepts an invitation and goes to the team board', async () => {
    const { fake, router } = setup();
    const fixture = TestBed.createComponent(NotificationBell);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    el.querySelector('button')!.click();
    await fixture.whenStable();

    expect(el.querySelector('[data-testid="invitation-item"]')?.textContent).toContain('Time Rosa');
    Array.from(el.querySelectorAll('button'))
      .find((b) => b.textContent?.trim() === 'Aceitar')!
      .click();
    await settle(fixture);

    expect(fake.accept).toHaveBeenCalledWith(INVITATION);
    expect(router.navigate).toHaveBeenCalledWith(['/teams', 4]);
  });
});
