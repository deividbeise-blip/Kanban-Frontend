import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { NOTIFICATIONS_POLL_MS, NotificationCenter } from './notification-center';

const NOTIFICATIONS_URL = '/api/notifications?isRead=false';
const INVITATIONS_URL = '/api/invitations/mine';

describe('NotificationCenter', () => {
  let center: NotificationCenter;
  let backend: HttpTestingController;
  let visibility: DocumentVisibilityState;

  beforeEach(() => {
    vi.useFakeTimers();
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    center = TestBed.inject(NotificationCenter);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    center.stop();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function answer(notifications: unknown[] = [], invitations: unknown[] = []) {
    backend.expectOne(NOTIFICATIONS_URL).flush(notifications);
    backend.expectOne(INVITATIONS_URL).flush(invitations);
  }

  it('counts unread notifications plus pending invitations', () => {
    center.start();
    vi.advanceTimersByTime(0);
    answer(
      [{ id: 1, message: 'Oi', read: false, createdAt: '2026-01-01T10:00:00', userId: 1 }],
      [{ id: 7, status: 'PENDING', teamName: 'Time' }],
    );

    expect(center.count()).toBe(2);
    // O campo "read" do Jackson vira "isRead"
    expect(center.notifications()[0].isRead).toBe(false);
  });

  it('polls every 30 seconds and pauses while the tab is hidden', () => {
    center.start();
    vi.advanceTimersByTime(0);
    answer();

    vi.advanceTimersByTime(NOTIFICATIONS_POLL_MS);
    answer();

    visibility = 'hidden';
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(NOTIFICATIONS_POLL_MS * 3);
    backend.expectNone(NOTIFICATIONS_URL);

    // Voltou para a aba: busca na hora.
    visibility = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(0);
    answer();
  });

  it('keeps polling after an error', () => {
    center.start();
    vi.advanceTimersByTime(0);
    backend.expectOne(NOTIFICATIONS_URL).flush(null, { status: 500, statusText: 'Erro' });
    backend.expectOne(INVITATIONS_URL);
    expect(center.error()).not.toBeNull();

    vi.advanceTimersByTime(NOTIFICATIONS_POLL_MS);
    answer();
    expect(center.error()).toBeNull();
  });
});
