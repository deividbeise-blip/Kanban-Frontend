import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Observable } from 'rxjs';
import { InvitationsApi } from './invitations-api';
import { TeamsApi } from './teams-api';

describe('team management endpoints', () => {
  let teams: TeamsApi;
  let invitations: InvitationsApi;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    teams = TestBed.inject(TeamsApi);
    invitations = TestBed.inject(InvitationsApi);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  const cases: [string, () => Observable<unknown>, string, string, unknown][] = [
    ['rename', () => teams.rename(3, 'Novo'), 'PUT', '/api/teams/3', { name: 'Novo' }],
    ['delete', () => teams.delete(3), 'DELETE', '/api/teams/3', null],
    [
      'transferMaster',
      () => teams.transferMaster(3, 8),
      'POST',
      '/api/teams/3/transfer-master',
      { userId: 8 },
    ],
    ['removeMember', () => teams.removeMember(3, 8), 'DELETE', '/api/teams/3/members/8', null],
    ['leave', () => teams.leave(3), 'POST', '/api/teams/3/leave', null],
    [
      'cancel invitation',
      () => invitations.cancel(3, 5),
      'DELETE',
      '/api/teams/3/invitations/5',
      null,
    ],
  ];

  for (const [name, call, method, url, body] of cases) {
    it(`${name} calls ${method} ${url}`, () => {
      call().subscribe();
      const req = backend.expectOne(url);
      expect(req.request.method).toBe(method);
      expect(req.request.body).toEqual(body);
      req.flush(null);
    });
  }
});
