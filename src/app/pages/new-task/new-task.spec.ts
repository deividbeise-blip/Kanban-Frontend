import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { settle } from '../../../testing/settle';
import { AuthService } from '../../core/auth/auth.service';
import { NewTask } from './new-task';

const MEMBERS = [
  { id: 1, userId: 1, teamId: 3, joinedAt: '', userName: 'Ana', userEmail: 'ana@x.com' },
  { id: 2, userId: 2, teamId: 3, joinedAt: '', userName: 'Bia', userEmail: 'bia@x.com' },
];

describe('NewTask', () => {
  let backend: HttpTestingController;

  function setup(userId: number) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { user: signal({ id: userId }) } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ teamId: '3' }) } },
        },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
  }

  async function render() {
    const fixture = TestBed.createComponent(NewTask);
    fixture.detectChanges();
    // Ana (id 1) é a master da equipe.
    backend.expectOne('/api/teams/mine').flush([{ id: 3, name: 'Time', masterId: 1 }]);
    backend.expectOne('/api/team-members/team/3').flush(MEMBERS);
    await settle(fixture);
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('shows the form with every team member as assignee option for the master', async () => {
    setup(1);
    const { el } = await render();
    const options = Array.from(el.querySelectorAll('option')).map((o) => o.textContent?.trim());
    expect(options).toContain('Ana (ana@x.com)');
    expect(options).toContain('Bia (bia@x.com)');
  });

  it('lets a member who is not master create a task for another member', async () => {
    setup(2);
    const { fixture, el } = await render();
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    expect(el.querySelector('form')).not.toBeNull();
    expect(el.textContent).not.toContain('Só o master');

    const title = el.querySelector('input')!;
    title.value = 'Tela de perfil';
    title.dispatchEvent(new Event('input'));
    const select = el.querySelector('select')!;
    // Escolhe a Ana (a master) como responsável.
    select.value = Array.from(select.options).find((o) => o.textContent?.includes('Ana'))!.value;
    select.dispatchEvent(new Event('change'));
    el.querySelector('form')!.dispatchEvent(new Event('submit'));

    const req = backend.expectOne('/api/tasks');
    expect(req.request.body).toEqual({
      title: 'Tela de perfil',
      description: null,
      userId: 1,
      teamId: 3,
    });
    req.flush({});
    await settle(fixture);
    expect(router.navigate).toHaveBeenCalledWith(['/teams', 3]);
  });
});
