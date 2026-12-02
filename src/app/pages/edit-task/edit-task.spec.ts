import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { settle } from '../../../testing/settle';
import { AuthService } from '../../core/auth/auth.service';
import { EditTask } from './edit-task';

describe('EditTask', () => {
  // A equipe tem masterId 1. Editar vale para o master e para qualquer membro.
  const users: [string, number][] = [
    ['the master', 1],
    ['a member who is not master', 2],
  ];

  for (const [who, userId] of users) {
    it(`lets ${who} edit the task and sends PUT on save`, async () => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter([]),
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: AuthService, useValue: { user: signal({ id: userId }) } },
          {
            provide: ActivatedRoute,
            useValue: {
              snapshot: { paramMap: convertToParamMap({ teamId: '3', taskId: '9' }) },
            },
          },
        ],
      });
      const router = TestBed.inject(Router);
      vi.spyOn(router, 'navigate').mockResolvedValue(true);
      const backend = TestBed.inject(HttpTestingController);

      const fixture = TestBed.createComponent(EditTask);
      fixture.detectChanges();
      backend.expectOne('/api/teams/mine').flush([{ id: 3, name: 'Time', masterId: 1 }]);
      backend
        .expectOne('/api/team-members/team/3')
        .flush([{ id: 1, userId: 2, teamId: 3, userName: 'Bia', userEmail: 'bia@x.com' }]);
      backend.expectOne('/api/tasks/team/3').flush([
        {
          id: 9,
          title: 'Login',
          description: 'Tela',
          status: 'Doing',
          userId: 2,
          userName: 'Bia',
          teamId: 3,
        },
      ]);
      await settle(fixture);

      const el = fixture.nativeElement as HTMLElement;
      expect(el.querySelector('input')?.value).toBe('Login');
      el.querySelector('form')!.dispatchEvent(new Event('submit'));

      const put = backend.expectOne('/api/tasks/9');
      expect(put.request.method).toBe('PUT');
      expect(put.request.body).toEqual({ title: 'Login', description: 'Tela', userId: 2 });
      put.flush({});
      await settle(fixture);
      expect(router.navigate).toHaveBeenCalledWith(['/teams', 3]);
    });
  }
});
